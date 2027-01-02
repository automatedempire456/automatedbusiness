/**
 * Builds automation/out/tiktok-pack/: one MP4 per queue item plus schedule.csv, for manual
 * bulk upload in TikTok Studio. Unaudited TikTok API apps can only post private videos,
 * so nothing is posted from here.
 *
 *   node scripts/export-tiktok-pack.mjs [--start 2027-01-04] [--limit 20] [--csv-only]
 */
import fs from "node:fs";
import path from "node:path";
import { alternateColors, buildStaticReel, indexCatalogByImage, loadJson } from "./lib/shared.mjs";

const OUT = path.resolve("automation/out/tiktok-pack");
const SLOTS = ["15:30", "19:30"];
const TAGS = "#memes #relatable #funny";

const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const start = opt("--start") || new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
if (!/^\d{4}-\d\d-\d\d$/.test(start) || Number.isNaN(Date.parse(start))) {
  throw new Error(`--start must be YYYY-MM-DD, got "${start}"`);
}

const config = loadJson(path.resolve("automation/config.json"));
const queue = loadJson(path.resolve("automation/queue.json"));
const byImage = indexCatalogByImage(loadJson(path.resolve("automation/catalog.json")));
const colorOf = (item) => byImage.get(item.image)?.color || "unknown";
const items = alternateColors(queue, colorOf).slice(0, Number(opt("--limit")) || queue.length);

const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
const rows = [["order", "file", "color", "shirt", "caption", "hashtags", "date", "time_cet"]];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
items.forEach((item, i) => {
  const file = `${String(i + 1).padStart(2, "0")}-${colorOf(item)}-${item.id}.mp4`;
  const date = new Date(Date.parse(start) + Math.floor(i / SLOTS.length) * 86_400_000).toISOString().slice(0, 10);
  if (!args.includes("--csv-only")) buildStaticReel(item.image, path.join(OUT, file), config, item);
  rows.push([
    i + 1, file, colorOf(item), byImage.get(item.image)?.title || item.id,
    config.fixedCaption || "Shirt is now available. Link in bio.", TAGS, date, SLOTS[i % SLOTS.length],
  ]);
});
// The BOM makes Excel read the curly apostrophes correctly.
fs.writeFileSync(path.join(OUT, "schedule.csv"), `\uFEFF${rows.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`, "utf8");
console.log(`TikTok pack: ${items.length} videos from ${start}, in ${path.relative(process.cwd(), OUT)}`);
