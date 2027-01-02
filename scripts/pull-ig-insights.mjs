/**
 * Weekly Instagram performance pull. Ranks designs, templates and colours by
 * (shares * 2 + saves + likes * 0.25) / reach and writes automation/analytics.json.
 *
 *   node scripts/pull-ig-insights.mjs
 *
 * Env: IG_ACCESS_TOKEN (needs the manage_insights permission for reach, saves and shares).
 * Without the token or the scope it reports why and exits 0.
 */
import path from "node:path";
import {
  classifyTemplate, graphBase, indexCatalogByImage, loadJson, notifyDiscord, saveJson,
} from "./lib/shared.mjs";

const ANALYTICS_PATH = path.resolve("automation/analytics.json");
// Meta replaced the retired `plays` metric with `views`, on every API version.
const METRICS = ["reach", "views", "likes", "comments", "shares", "saved"];
const MAX_SNAPSHOTS = 12;
// Pulls small samples toward the account average, so one lucky post with 20 views can't win.
const PRIOR_REACH = 500;
// A DM share pushes a Reel to new people, so it counts most.
const points = (m) => (m.shares || 0) * 2 + (m.saved || 0) + (m.likes || 0) * 0.25;
const ratio = (n, reach) => (reach > 0 ? Number(((n || 0) / reach).toFixed(5)) : null);
const ratesOf = (m) => ({
  sharesRate: ratio(m.shares, m.reach), savesRate: ratio(m.saved, m.reach),
  likesRate: ratio(m.likes, m.reach), viewsPerReach: ratio(m.views, m.reach),
});

const token = process.env.IG_ACCESS_TOKEN?.trim();

async function graph(endpoint, params) {
  const qs = new URLSearchParams({ ...params, access_token: token });
  const res = await fetch(`${graphBase(token)}/${endpoint}?${qs}`, { signal: AbortSignal.timeout(30_000) });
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
        state.note = "the manage_insights permission is not granted, so only likes and comments are available";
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
    const g = (groups[keyOf(m)] ||= { posts: 0, reach: 0, views: 0, shares: 0, saved: 0, likes: 0 });
    g.posts += 1;
    for (const k of ["reach", "views", "shares", "saved", "likes"]) g[k] += m.latest[k] || 0;
  }
  const all = Object.values(groups);
  const reach = all.reduce((n, g) => n + g.reach, 0);
  const average = reach ? all.reduce((n, g) => n + points(g), 0) / reach : 0;
  for (const g of all) {
    Object.assign(g, ratesOf(g));
    g.rate = g.reach ? points(g) / g.reach : 0;
    g.score = (points(g) + average * PRIOR_REACH) / (g.reach + PRIOR_REACH);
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
      const latest = { ...media[id].latest, ...metrics };
      media[id].latest = { ...latest, ...ratesOf(latest) };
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
    `${best ? ` Best template by weighted shares, saves and likes per reach: ${best}.` : ""}${state.note ? ` Note: ${state.note}.` : ""}`
  );
}

main().catch(async (err) => {
  console.error(err);
  await notifyDiscord(`[cold.fax] Insights pull FAILED: ${err.message}`);
  process.exit(1);
});
