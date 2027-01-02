/**
 * Full Autonomous $0 Instagram Reels & Feed Publisher for cold.fax
 * Runs inside GitHub Actions on a scheduled cron (zero paid tools).
 *
 * Modes:
 *   node scripts/autopost-instagram.mjs validate  -> checks config, queue & image files
 *   node scripts/autopost-instagram.mjs build     -> renders pure static 9:16 H.264 MP4 via FFmpeg
 *   node scripts/autopost-instagram.mjs publish   -> publishes via Meta Graph API & updates queue
 *
 * Required GitHub Secrets for live publishing:
 *   IG_ACCESS_TOKEN      Long-lived token, from Instagram Login or Facebook Login
 *   IG_USER_ID           Instagram account ID. Only needed with a Facebook Login token
 *
 * Optional GitHub Secrets:
 *   DISCORD_WEBHOOK_URL  Free webhook URL for publish/error alerts
 */

import fs from "node:fs";
import path from "node:path";
import {
  buildStaticReel,
  graphBase,
  indexCatalogByImage,
  isInstagramLogin,
  loadJson,
  notifyDiscord,
  saveJson,
} from "./lib/shared.mjs";

const CONFIG_PATH = path.resolve("automation/config.json");
const QUEUE_PATH = path.resolve("automation/queue.json");
const CATALOG_PATH = path.resolve("automation/catalog.json");
const ANALYTICS_PATH = path.resolve("automation/analytics.json");
const OUT_MP4 = path.resolve("automation/out/latest.mp4");
const DRY_RUN = process.env.DRY_RUN === "true";

function requireEnv(name) {
  const val = process.env[name];
  if (!val || !val.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val.trim();
}

/**
 * Picks the next item to publish:
 * 1. Unposted items first, in queue order.
 * 2. If all are posted and config.loopQueue is true, items past config.cooldownDays,
 *    oldest first.
 * 3. With config.prioritizeWinners, step 2 ranks by the analytics.json score instead. Anything
 *    that has waited twice the cooldown still goes first, so nothing is starved.
 * In every case the opposite shirt colour to the last post wins if one is available,
 * which keeps the white/black checkerboard grid.
 */
function selectNextItem(queue, config, colorOf, scores) {
  const entries = queue.map((item, index) => ({
    item,
    index,
    at: Date.parse(item.postedAt || "") || 0,
  }));
  const last = entries.filter((e) => e.at).sort((a, b) => b.at - a.at)[0];
  const lastColor = last ? colorOf(last.item) : null;
  const pick = (list) => list.find((e) => colorOf(e.item) !== lastColor) || list[0];

  const unposted = entries.filter((e) => !e.item.posted);
  if (unposted.length > 0) return { ...pick(unposted), isLoop: false };
  if (!config.loopQueue) return null;

  const cooldownMs = Math.max(0, Number(config.cooldownDays ?? 3)) * 86_400_000;
  const now = Date.now();
  const eligible = entries
    .filter((e) => now - e.at >= cooldownMs)
    .sort((a, b) => a.at - b.at);
  if (eligible.length === 0) return null;

  if (config.prioritizeWinners) {
    const overdue = (e) => (now - e.at >= cooldownMs * 2 ? 1 : 0);
    const score = (e) => Number(scores[e.item.id]?.score ?? 0);
    eligible.sort((a, b) => overdue(b) - overdue(a) || score(b) - score(a) || a.at - b.at);
  }
  return { ...pick(eligible), isLoop: true };
}

async function graphPost(endpoint, params) {
  const url = `${graphBase(params.access_token)}/${endpoint}`;
  const res = await fetch(url, {
    method: "POST",
    body: new URLSearchParams(params),
  });
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(
      `Graph API POST ${endpoint} failed: ${JSON.stringify(data.error || data)}`
    );
  }
  return data;
}

async function graphGet(endpoint, params) {
  const qs = new URLSearchParams(params).toString();
  const url = `${graphBase(params.access_token)}/${endpoint}?${qs}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(
      `Graph API GET ${endpoint} failed: ${JSON.stringify(data.error || data)}`
    );
  }
  return data;
}

async function waitForContainerReady(containerId, accessToken) {
  const maxAttempts = 24;
  for (let i = 1; i <= maxAttempts; i++) {
    const status = await graphGet(containerId, {
      fields: "status_code,status",
      access_token: accessToken,
    });
    console.log(
      `Container check ${i}/${maxAttempts}: ${status.status_code || "UNKNOWN"}`
    );
    if (status.status_code === "FINISHED") return;
    if (status.status_code === "ERROR" || status.status_code === "EXPIRED") {
      throw new Error(`Instagram rejected media: ${JSON.stringify(status)}`);
    }
    await new Promise((r) => setTimeout(r, 10_000));
  }
  throw new Error("Timed out waiting for Instagram container processing.");
}

function resolveCaption(item, index, queue, config) {
  if (config.captionMode === "fixed") {
    return `${config.fixedCaption}\n\n${config.fixedHashtags}`;
  }
  const count = Number(item.postCount || 0);
  const variants = Array.isArray(item.captionVariants) && item.captionVariants.length > 0
    ? item.captionVariants
    : [item.caption];
  const baseCaption = String(variants[count % variants.length] || item.caption).trim();

  const pools = Array.isArray(config.hashtagPools) && config.hashtagPools.length > 0
    ? config.hashtagPools
    : [];
  if (pools.length === 0 || baseCaption.includes("#")) {
    return baseCaption;
  }
  const totalPosts = queue.reduce((sum, entry) => sum + Number(entry.postCount || 0), 0);
  const tags = String(pools[(totalPosts + index) % pools.length]).trim();
  return `${baseCaption}\n\n${tags}`;
}

async function main() {
  const mode = process.argv[2] || "publish";
  const config = loadJson(CONFIG_PATH);
  const queue = loadJson(QUEUE_PATH);
  const catalogByImage = indexCatalogByImage(loadJson(CATALOG_PATH, []));
  const colorOf = (item) => catalogByImage.get(item.image)?.color || "unknown";
  const scores = loadJson(ANALYTICS_PATH, {}).items || {};

  if (mode === "validate") {
    if (!Array.isArray(queue) || queue.length === 0) {
      throw new Error("Queue is empty.");
    }
    for (const entry of queue) {
      if (!entry.id || !entry.image || !entry.caption?.trim()) {
        throw new Error(`Invalid queue entry: ${JSON.stringify(entry)}`);
      }
      if (!fs.existsSync(path.resolve(entry.image))) {
        throw new Error(`Missing image file for ${entry.id}: ${entry.image}`);
      }
      const span = entry.textSpan;
      if (span && !(Array.isArray(span) && span.length === 2 && span[0] >= 0 && span[0] < span[1])) {
        throw new Error(`Invalid textSpan for ${entry.id}: ${JSON.stringify(span)}`);
      }
    }
    const next = selectNextItem(queue, config, colorOf, scores);
    console.log(
      `Queue valid (${queue.length} items). Next up: ${next ? next.item.id : "none (cooldown)"}`
    );
    return;
  }

  const selection = selectNextItem(queue, config, colorOf, scores);
  if (!selection) {
    console.log("No eligible item to post right now (queue complete or cooldown active).");
    return;
  }

  const { index, item, isLoop } = selection;
  const postFormat = config.mode === "feed" ? "feed" : "reels";
  const firstComment = String(item.firstComment || config.defaultFirstComment || "").trim();
  const captionToPost = resolveCaption(item, index, queue, config);
  console.log(
    `Selected ${item.id} | format=${postFormat} | loop=${isLoop} | postCount=${item.postCount || 0} | image=${item.image}`
  );

  if (mode === "next") {
    console.log(JSON.stringify({ id: item.id, image: item.image, format: postFormat, caption: captionToPost }));
    return;
  }

  if (mode === "build") {
    if (postFormat === "reels") {
      buildStaticReel(item.image, OUT_MP4, config, item);
    } else {
      console.log("Feed photo mode selected — skipping FFmpeg MP4 build.");
    }
    return;
  }

  // Publish mode
  if (postFormat === "reels" && !fs.existsSync(OUT_MP4)) {
    buildStaticReel(item.image, OUT_MP4, config, item);
  }

  if (DRY_RUN) {
    console.log("DRY_RUN=true — skipping live Instagram API call.");
    console.log("Would publish:", {
      id: item.id,
      format: postFormat,
      caption: captionToPost,
      firstComment: firstComment || null,
    });
    return;
  }

  const accessToken = requireEnv("IG_ACCESS_TOKEN");
  let igUserId = process.env.IG_USER_ID?.trim();
  if (!igUserId && isInstagramLogin(accessToken)) {
    const me = await graphGet("me", { fields: "user_id,username", access_token: accessToken });
    igUserId = me.user_id;
    console.log(`Publishing as @${me.username}`);
  }
  if (!igUserId) igUserId = requireEnv("IG_USER_ID");

  let container;
  if (postFormat === "reels") {
    const videoUrl = requireEnv("PUBLIC_VIDEO_URL");
    console.log(`Creating REELS container from ${videoUrl}`);
    container = await graphPost(`${igUserId}/media`, {
      media_type: "REELS",
      video_url: videoUrl,
      caption: captionToPost,
      share_to_feed: String(config.shareToFeed !== false),
      access_token: accessToken,
    });
  } else {
    const repoBase = requireEnv("PUBLIC_REPO_RAW_BASE");
    const imageUrl = `${repoBase.replace(/\/$/, "")}/${item.image.replace(/^\//, "")}`;
    console.log(`Creating IMAGE container from ${imageUrl}`);
    container = await graphPost(`${igUserId}/media`, {
      image_url: imageUrl,
      caption: captionToPost,
      access_token: accessToken,
    });
  }

  if (!container.id) {
    throw new Error(`No container ID returned: ${JSON.stringify(container)}`);
  }

  if (postFormat === "reels") {
    await waitForContainerReady(container.id, accessToken);
  } else {
    await new Promise((r) => setTimeout(r, 3_000));
  }

  const published = await graphPost(`${igUserId}/media_publish`, {
    creation_id: container.id,
    access_token: accessToken,
  });

  const mediaId = String(published.id || "");
  console.log(`Published Instagram ${postFormat.toUpperCase()} ID: ${mediaId}`);

  if (firstComment) {
    try {
      const commentRes = await graphPost(`${mediaId}/comments`, {
        message: firstComment,
        access_token: accessToken,
      });
      console.log(`Posted first comment ID: ${commentRes.id || "ok"}`);
    } catch (err) {
      console.warn("First comment skipped (non-fatal):", err.message);
    }
  }

  queue[index] = {
    ...item,
    posted: true,
    postCount: Number(item.postCount || 0) + 1,
    postedAt: new Date().toISOString(),
    igMediaId: mediaId,
  };
  saveJson(QUEUE_PATH, queue);
  await notifyDiscord(
    `[cold.fax] Published ${postFormat.toUpperCase()} **${item.id}** (loop=${isLoop}, igId=${mediaId})`
  );
}

main().catch(async (err) => {
  console.error(err);
  await notifyDiscord(`[cold.fax] Autopost FAILED: ${err.message}`);
  process.exit(1);
});
