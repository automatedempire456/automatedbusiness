/**
 * Weekly Instagram performance pull. Ranks designs, templates and colours by
 * (saves + shares) / reach and writes automation/analytics.json.
 *
 *   node scripts/pull-ig-insights.mjs
 *
 * Env: IG_ACCESS_TOKEN (needs instagram_manage_insights for reach, saves and shares).
 * Without the token or the scope it reports why and exits 0.
 */
import path from "node:path";
import {
  GRAPH_VERSION, classifyTemplate, indexCatalogByImage, loadJson, notifyDiscord, saveJson,
} from "./lib/shared.mjs";

const ANALYTICS_PATH = path.resolve("automation/analytics.json");
// Meta replaced the retired `plays` metric with `views`, on every API version.
const METRICS = ["reach", "views", "likes", "comments", "shares", "saved"];
const MAX_SNAPSHOTS = 12;
// Pulls small samples toward the account average, so one lucky post with 20 views can't win.
const PRIOR_REACH = 500;

const token = process.env.IG_ACCESS_TOKEN?.trim();

async function graph(endpoint, params) {
  const qs = new URLSearchParams({ ...params, access_token: token });
  const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${endpoint}?${qs}`, { signal: AbortSignal.timeout(30_000) });
  const data = await res.json();
  if (data.error) throw Object.assign(new Error(data.error.message), { code: data.error.code });
  return data;
}

const isToken = (e) => e.code === 190;
const isPermission = (e) => e.code === 10 || (e.code >= 200 && e.code < 300);
const readMetrics = (data) => Object.fromEntries(
  (data.data || []).map((m) => [m.name, m.values?.[0]?.value ?? m.total_value?.value ?? null])
);

async function fetchMetrics(mediaId, state) {
  if (state.insights) {
    try {
      return readMetrics(await graph(`${mediaId}/insights`, { metric: METRICS.join(",") }));
    } catch (err) {
      if (isToken(err)) throw err;
      if (isPermission(err)) {
        state.insights = false;
        state.note = "instagram_manage_insights is not granted, so only likes and comments are available";
      } else {
        // One unsupported metric fails the whole request, so ask for each separately.
        const out = {};
        for (const metric of METRICS) {
          try {
            Object.assign(out, readMetrics(await graph(`${mediaId}/insights`, { metric })));
          } catch (e) {
            if (isToken(e)) throw e;
          }
        }
        if (Object.keys(out).length) return out;
      }
    }
  }
  const basic = await graph(mediaId, { fields: "like_count,comments_count" });
  return { likes: basic.like_count ?? null, comments: basic.comments_count ?? null };
}

function rank(media, keyOf) {
  const groups = {};
  for (const m of media) {
    const g = (groups[keyOf(m)] ||= { posts: 0, reach: 0, savesAndShares: 0 });
    g.posts += 1;
    g.reach += m.latest.reach;
    g.savesAndShares += (m.latest.saved || 0) + (m.latest.shares || 0);
  }
  const all = Object.values(groups);
  const reach = all.reduce((n, g) => n + g.reach, 0);
  const average = reach ? all.reduce((n, g) => n + g.savesAndShares, 0) / reach : 0;
  for (const g of all) {
    g.rate = g.reach ? g.savesAndShares / g.reach : 0;
    g.score = (g.savesAndShares + average * PRIOR_REACH) / (g.reach + PRIOR_REACH);
  }
  return Object.fromEntries(Object.entries(groups).sort((a, b) => b[1].score - a[1].score));
}

async function main() {
  if (!token) {
    console.log("IG_ACCESS_TOKEN not set. Skipping insights.");
    return;
  }
  const queue = loadJson(path.resolve("automation/queue.json"));
  const byImage = indexCatalogByImage(loadJson(path.resolve("automation/catalog.json")));
  const analytics = loadJson(ANALYTICS_PATH, {});
  const media = analytics.media || {};

  // The queue only keeps each item's latest post, so earlier ones live on in analytics.json.
  for (const item of queue.filter((q) => q.igMediaId)) {
    const product = byImage.get(item.image);
    media[item.igMediaId] ||= {
      queueId: item.id, title: product?.title || item.id, postedAt: item.postedAt,
      template: classifyTemplate(product?.title), color: product?.color || "unknown", snapshots: [],
    };
  }
  const ids = Object.keys(media);
  if (!ids.length) {
    console.log("No published posts in queue.json yet. Nothing to measure.");
    return;
  }

  const state = { insights: true, note: null };
  const now = new Date().toISOString();
  let pulled = 0;
  for (const id of ids) {
    try {
      const metrics = await fetchMetrics(id, state);
      media[id].latest = { ...media[id].latest, ...metrics };
      media[id].snapshots = [...media[id].snapshots, { at: now, ...metrics }].slice(-MAX_SNAPSHOTS);
      pulled += 1;
    } catch (err) {
      console.warn(`${media[id].queueId} (${id}): ${err.message}`);
      if (isToken(err)) {
        state.note = "IG_ACCESS_TOKEN is invalid or expired";
        break;
      }
    }
  }

  const measured = Object.values(media).filter((m) => m.latest?.reach > 0);
  saveJson(ANALYTICS_PATH, {
    updatedAt: now,
    note: state.note,
    rankings: { template: rank(measured, (m) => m.template), color: rank(measured, (m) => m.color) },
    items: rank(measured, (m) => m.queueId),
    media,
  });
  console.log(`Insights: ${pulled}/${ids.length} posts read, ${measured.length} with reach data.`);
  if (state.note) console.log(`::warning title=insights::${state.note}`);
  const best = measured.length ? Object.keys(rank(measured, (m) => m.template))[0] : null;
  await notifyDiscord(
    `[cold.fax] Weekly insights: ${pulled}/${ids.length} posts read.` +
    `${best ? ` Best template by saves+shares per reach: ${best}.` : ""}${state.note ? ` Note: ${state.note}.` : ""}`
  );
}

main().catch(async (err) => {
  console.error(err);
  await notifyDiscord(`[cold.fax] Insights pull FAILED: ${err.message}`);
  process.exit(1);
});
