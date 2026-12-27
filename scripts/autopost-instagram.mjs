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
 *   IG_USER_ID           Your Instagram Business Account ID
 *   IG_ACCESS_TOKEN      Long-lived Meta Graph API token (instagram_content_publish)
 *
 * Optional GitHub Secrets:
 *   DISCORD_WEBHOOK_URL  Free webhook URL for publish/error alerts
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const GRAPH_VERSION = "v21.0";
const CONFIG_PATH = path.resolve("automation/config.json");
const QUEUE_PATH = path.resolve("automation/queue.json");
const OUT_DIR = path.resolve("automation/out");
const OUT_MP4 = path.join(OUT_DIR, "latest.mp4");
const DRY_RUN = process.env.DRY_RUN === "true";

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function saveJson(filePath, data) {
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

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
  } catch (err) {
    console.warn("Discord notification skipped:", err.message);
  }
}

/**
 * Picks the next item to publish:
 * 1. First unposted item in queue order.
 * 2. If all posted and config.loopQueue === true, picks the oldest posted item
 *    whose elapsed time >= config.cooldownDays so the account never goes silent.
 */
function selectNextItem(queue, config) {
  const unpostedIdx = queue.findIndex((item) => !item.posted);
  if (unpostedIdx !== -1) {
    return { index: unpostedIdx, item: queue[unpostedIdx], isLoop: false };
  }

  if (!config.loopQueue || queue.length === 0) {
    return null;
  }

  const cooldownMs = Math.max(0, Number(config.cooldownDays ?? 3)) * 86_400_000;
  const now = Date.now();

  let oldestIdx = -1;
  let oldestTime = Infinity;

  queue.forEach((entry, idx) => {
    const t = entry.postedAt ? Date.parse(entry.postedAt) : 0;
    if (Number.isNaN(t) || now - t >= cooldownMs) {
      if (t < oldestTime) {
        oldestTime = t;
        oldestIdx = idx;
      }
    }
  });

  if (oldestIdx === -1) return null;
  return { index: oldestIdx, item: queue[oldestIdx], isLoop: true };
}

function buildStaticReelMp4(imagePath, config, itemDuration) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const absImg = path.resolve(imagePath);
  if (!fs.existsSync(absImg)) {
    throw new Error(`Image file not found: ${absImg}`);
  }

  const w = Number(config.videoWidth || 1080);
  const h = Number(config.videoHeight || 1920);
  const fps = Number(config.fps || 30);
  const dur = Number(itemDuration || config.durationSec || 5);

  // Pure static image -> Meta-compliant H.264 9:16 MP4 + silent AAC + faststart moov atom.
  // Zero text, zero scrims, zero grain, zero watermarks, zero zoom.
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-loop",
      "1",
      "-i",
      absImg,
      "-f",
      "lavfi",
      "-i",
      "anullsrc=channel_layout=stereo:sample_rate=44100",
      "-t",
      String(dur),
      "-vf",
      `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},format=yuv420p`,
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "20",
      "-r",
      String(fps),
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-shortest",
      "-movflags",
      "+faststart",
      OUT_MP4,
    ],
    { stdio: "inherit" }
  );
  console.log(`Built pure static ${w}x${h} Reel (${dur}s): ${OUT_MP4}`);
}

async function graphPost(endpoint, params) {
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${endpoint}`;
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
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${endpoint}?${qs}`;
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
    }
    const next = selectNextItem(queue, config);
    console.log(
      `Queue valid (${queue.length} items). Next up: ${next ? next.item.id : "none (cooldown)"}`
    );
    return;
  }

  const selection = selectNextItem(queue, config);
  if (!selection) {
    console.log("No eligible item to post right now (queue complete or cooldown active).");
    return;
  }

  const { index, item, isLoop } = selection;
  const postFormat = config.mode === "feed" ? "feed" : "reels";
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
      buildStaticReelMp4(item.image, config, item.durationSec);
    } else {
      console.log("Feed photo mode selected — skipping FFmpeg MP4 build.");
    }
    return;
  }

  // Publish mode
  if (postFormat === "reels" && !fs.existsSync(OUT_MP4)) {
    buildStaticReelMp4(item.image, config, item.durationSec);
  }

  if (DRY_RUN) {
    console.log("DRY_RUN=true — skipping live Instagram API call.");
    console.log("Would publish:", {
      id: item.id,
      format: postFormat,
      caption: captionToPost,
      firstComment: item.firstComment || null,
    });
    return;
  }

  const igUserId = requireEnv("IG_USER_ID");
  const accessToken = requireEnv("IG_ACCESS_TOKEN");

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

  if (item.firstComment && String(item.firstComment).trim()) {
    try {
      const commentRes = await graphPost(`${mediaId}/comments`, {
        message: String(item.firstComment).trim(),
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
