/**
 * Automatically refreshes a long-lived Meta/Instagram User Access Token (60-day TTL).
 * Designed to run monthly inside GitHub Actions so autoposting never stops silently.
 *
 * Required Secrets:
 *   IG_ACCESS_TOKEN     Current long-lived Meta token
 *   META_APP_ID         Meta Developer App ID (Facebook Login tokens only)
 *   META_APP_SECRET     Meta Developer App Secret (Facebook Login tokens only)
 *
 * Optional Secrets:
 *   GH_PAT              Fine-grained GitHub PAT with Actions Secrets write permission
 *                       (if set, updates IG_ACCESS_TOKEN secret automatically via `gh` CLI)
 *   DISCORD_WEBHOOK_URL Optional free alert webhook
 */

import { execFileSync } from "node:child_process";
import { isInstagramLogin } from "./lib/shared.mjs";

const GRAPH_VERSION = process.env.GRAPH_API_VERSION?.trim() || "v21.0";

function requireEnv(name) {
  const val = process.env[name];
  if (!val || !val.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val.trim();
}

async function notifyDiscord(message) {
  const hook = process.env.DISCORD_WEBHOOK_URL;
  if (!hook || !hook.trim()) return;
  try {
    await fetch(hook.trim(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: message }),
    });
  } catch {
    // non-fatal
  }
}

async function main() {
  const currentToken = requireEnv("IG_ACCESS_TOKEN");
  let url;
  if (isInstagramLogin(currentToken)) {
    const qs = new URLSearchParams({ grant_type: "ig_refresh_token", access_token: currentToken });
    url = `https://graph.instagram.com/refresh_access_token?${qs}`;
  } else {
    const qs = new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: requireEnv("META_APP_ID"),
      client_secret: requireEnv("META_APP_SECRET"),
      fb_exchange_token: currentToken,
    });
    url = `https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token?${qs}`;
  }

  const res = await fetch(url);
  const data = await res.json();

  if (!res.ok || !data.access_token) {
    throw new Error(
      `Token refresh failed: ${JSON.stringify(data.error || { status: res.status })}`
    );
  }

  const days = data.expires_in
    ? Math.round(Number(data.expires_in) / 86400)
    : 60;
  console.log(`Refreshed Meta long-lived token (valid ~${days} days).`);

  if (process.env.GH_PAT?.trim() && process.env.GITHUB_REPOSITORY?.trim()) {
    execFileSync(
      "gh",
      ["secret", "set", "IG_ACCESS_TOKEN", "--repo", process.env.GITHUB_REPOSITORY],
      {
        input: data.access_token,
        env: { ...process.env, GH_TOKEN: process.env.GH_PAT.trim() },
        stdio: ["pipe", "inherit", "inherit"],
      }
    );
    console.log("Updated GitHub Secret IG_ACCESS_TOKEN automatically.");
    await notifyDiscord(
      `[cold.fax] Refreshed IG_ACCESS_TOKEN automatically (valid ~${days} days).`
    );
  } else {
    console.log(
      "GH_PAT not set — token refresh succeeded, but secret must be updated manually in GitHub Settings."
    );
    await notifyDiscord(
      `[cold.fax] Meta token check OK (~${days}d). Add GH_PAT secret to enable hands-free secret rotation.`
    );
  }
}

main().catch(async (err) => {
  console.error(err.message);
  await notifyDiscord(`[cold.fax] Token refresh FAILED: ${err.message}`);
  process.exit(1);
});
