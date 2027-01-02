/** Helpers shared by the cold.fax automation scripts. No npm dependencies. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Meta removes v21.0 on 2027-01-21. Override with the GRAPH_API_VERSION repo variable.
export const GRAPH_VERSION = process.env.GRAPH_API_VERSION?.trim() || "v21.0";

/**
 * Two kinds of token work. Instagram Login tokens ("IG...") need no Facebook Page and use
 * graph.instagram.com. Facebook Login tokens ("EA...") use graph.facebook.com.
 */
export const isInstagramLogin = (token) => String(token || "").startsWith("IG");
export const graphBase = (token) =>
  `https://${isInstagramLogin(token) ? "graph.instagram.com" : "graph.facebook.com"}/${GRAPH_VERSION}`;

export function loadJson(filePath, fallback) {
  if (!fs.existsSync(filePath)) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing file: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

export function saveJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export async function notifyDiscord(message) {
  const hook = process.env.DISCORD_WEBHOOK_URL?.trim();
  if (!hook) return;
  try {
    await fetch(hook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Messages can contain third-party text, so never let it ping anyone.
      body: JSON.stringify({ content: message.slice(0, 1900), allowed_mentions: { parse: [] } }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    console.warn("Discord notification skipped:", err.message);
  }
}

/** Queue entries carry no colour or phrase, so join them to the catalog by image path. */
export function indexCatalogByImage(catalog) {
  return new Map(catalog.map((item) => [item.image, item]));
}

export function normalizePhrase(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[’‘'`]/g, "")
    .replace(/[^a-z0-9?]+/g, " ")
    .trim();
}

export function countWords(text) {
  return normalizePhrase(text).replace(/\?/g, " ").split(/\s+/).filter(Boolean).length;
}

export function classifyTemplate(text) {
  const p = normalizePhrase(text);
  if (/^ceo of\b/.test(p)) return "ceo_of";
  if (/^at first\b/.test(p)) return "at_first";
  if (/^(are|is|do|did|can|have|why|what|how|who)\b[^?]*\?/.test(p)) return "qa";
  const words = countWords(text);
  return words > 0 && words <= 7 ? "short_warning" : "other";
}

/** Reorders a list so colours alternate, keeping the order within each colour. */
export function alternateColors(items, colorOf) {
  const rest = [...items];
  const out = [];
  while (rest.length) {
    const last = out.length ? colorOf(out[out.length - 1]) : null;
    const i = rest.findIndex((x) => colorOf(x) !== last);
    out.push(...rest.splice(i === -1 ? 0 : i, 1));
  }
  return out;
}

function imageSize(file) {
  const out = execFileSync("ffprobe", [
    "-v", "error", "-select_streams", "v:0",
    "-show_entries", "stream=width,height", "-of", "csv=p=0", file,
  ]).toString();
  const [w, h] = out.trim().split(",").map(Number);
  return { w, h };
}

const even = (n) => 2 * Math.floor(n / 2);

/**
 * A 3:4 photo loses 25% of its width in a centred 9:16 crop, which can cut the
 * shirt text. `textSpan` ([left, right] in source pixels) moves the crop onto the
 * text. If the text is wider than the crop, the frame widens and the missing
 * height comes from stretching the lowest 28% of the photo, below the text.
 */
export function reelFilter({ w: srcW, h: srcH }, outW, outH, textSpan) {
  const finish = `scale=${outW}:${outH}:out_range=tv,setsar=1,format=yuv420p`;
  const baseW = Math.min(srcW, srcH * (outW / outH));
  if (!textSpan || baseW >= srcW) {
    return `scale=${outW}:${outH}:force_original_aspect_ratio=increase:out_range=tv,crop=${outW}:${outH},setsar=1,format=yuv420p`;
  }
  const [left, right] = textSpan;
  const margin = Math.round(srcW * 0.035);
  const cropW = even(Math.min(srcW, Math.max(baseW, right - left + margin * 2)));
  const x = Math.round(Math.min(srcW - cropW, Math.max(0, (left + right) / 2 - cropW / 2)));
  const fill = even(Math.max(0, (cropW * outH) / outW - srcH));
  const crop = `crop=${cropW}:${srcH}:${x}:0`;
  if (fill < 2) return `${crop},${finish}`;
  const strip = even(srcH * 0.28);
  return `${crop},split[a][b];[a]crop=${cropW}:${srcH - strip}:0:0[t];` +
    `[b]crop=${cropW}:${strip}:0:${srcH - strip},scale=${cropW}:${strip + fill}[m];[t][m]vstack,${finish}`;
}

/** Pure static image -> H.264 9:16 MP4 + silent AAC + faststart. No text, zoom or grain. */
export function buildStaticReel(imagePath, outPath, config, item = {}) {
  const src = path.resolve(imagePath);
  if (!fs.existsSync(src)) throw new Error(`Image file not found: ${src}`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const w = Number(config.videoWidth || 1080);
  const h = Number(config.videoHeight || 1920);
  const dur = Number(item.durationSec || config.durationSec || 5);
  execFileSync("ffmpeg", [
    "-y", "-v", "error", "-loop", "1", "-i", src,
    "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100",
    "-t", String(dur),
    "-vf", reelFilter(imageSize(src), w, h, item.textSpan),
    "-c:v", "libx264", "-preset", "medium", "-crf", "20",
    "-pix_fmt", "yuv420p", "-color_range", "tv",
    "-r", String(config.fps || 30),
    "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart",
    outPath,
  ], { stdio: "inherit" });
  console.log(`Built pure static ${w}x${h} Reel (${dur}s): ${outPath}`);
}
