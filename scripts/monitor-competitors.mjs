/**
 * Weekly competitor monitor for cold.fax. Reads public storefront data only.
 *
 *   node scripts/monitor-competitors.mjs
 *
 * Per source it tries Shopify /products.json, then the product sitemap, then /products/
 * links on public HTML pages. robots.txt is respected, and a failing source keeps its
 * previous snapshot. Nothing here logs in or scrapes Instagram.
 *
 * Optional env: IG_USER_ID + IG_ACCESS_TOKEN (Meta Business Discovery), DISCORD_WEBHOOK_URL
 */
import fs from "node:fs";
import path from "node:path";
import {
  GRAPH_VERSION, classifyTemplate, countWords, isInstagramLogin, loadJson, normalizePhrase, notifyDiscord, saveJson,
} from "./lib/shared.mjs";

const DIR = path.resolve("automation/competitors");
const SNAPSHOT_PATH = path.join(DIR, "snapshot.json");
const USER_AGENT = "coldfax-monitor/1.0 (+https://coldfax.shop)";
const COLORS = ["black", "white", "charcoal", "grey", "gray", "cream", "navy", "red", "pink", "green", "blue", "brown", "beige"];

const clean = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
const decode = (s) => s.replace(/&#0?39;|&rsquo;|&#8217;/g, "’").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

async function get(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "*/*" },
    signal: AbortSignal.timeout(20_000),
  });
  return { status: res.status, ok: res.ok, text: await res.text() };
}

/** Disallow/Allow prefixes that robots.txt sets for every crawler. */
function parseRobots(text) {
  const rules = [];
  let applies = false;
  let inAgents = false;
  for (const raw of text.split("\n")) {
    const m = raw.replace(/#.*/, "").match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    if (key === "user-agent") {
      if (!inAgents) applies = false;
      inAgents = true;
      if (m[2] === "*") applies = true;
    } else {
      inAgents = false;
      if (applies && m[2] && (key === "disallow" || key === "allow")) {
        const body = m[2].replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$");
        rules.push({ allow: key === "allow", len: m[2].length, re: new RegExp(`^${body}`) });
      }
    }
  }
  return (p) => {
    const hit = rules.filter((r) => r.re.test(p)).sort((a, b) => b.len - a.len || b.allow - a.allow)[0];
    return !hit || hit.allow;
  };
}

function product(key, title, extra = {}) {
  const t = clean(title);
  return {
    key, title: t, price: null, compareAt: null, colors: [], publishedAt: null,
    words: countWords(t), template: classifyTemplate(t), ...extra,
  };
}

async function fromShopify(base, fetchPath) {
  const all = [];
  for (let page = 1; page <= 10; page += 1) {
    const { text } = await fetchPath(`/products.json?limit=250&page=${page}`);
    const list = JSON.parse(text).products;
    if (!Array.isArray(list)) throw new Error("no product list in JSON");
    for (const p of list) {
      const variants = p.variants || [];
      const cheapest = variants.map((v) => ({ price: Number(v.price), was: Number(v.compare_at_price) }))
        .filter((v) => v.price > 0).sort((a, b) => a.price - b.price)[0];
      const optionText = (p.options || []).filter((o) => /colou?r/i.test(o.name)).flatMap((o) => o.values).join(" ");
      const colorText = `${optionText} ${p.title}`.toLowerCase();
      all.push(product(p.handle, p.title, {
        price: cheapest?.price ?? null,
        compareAt: cheapest?.was > cheapest?.price ? cheapest.was : null,
        colors: COLORS.filter((c) => new RegExp(`\\b${c}\\b`).test(colorText)),
        publishedAt: p.published_at || null,
      }));
    }
    if (list.length < 250) break;
  }
  return all;
}

const handleToTitle = (h) => decodeURIComponent(h).replace(/[-_]+/g, " ");

function fromProductLinks(text) {
  const handles = new Set([...text.matchAll(/\/products\/([a-z0-9%_-]+)/gi)].map((m) => m[1]));
  return [...handles].map((h) => product(h, handleToTitle(h)));
}

async function fromSitemap(base, fetchPath) {
  const index = await fetchPath("/sitemap.xml");
  const nested = [...index.text.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)]
    .map((m) => decode(m[1]))
    .filter((u) => /sitemap[^/]*product/i.test(u) && new URL(u).origin === new URL(base).origin)
    .slice(0, 5);
  let text = index.text;
  for (const url of nested) {
    const u = new URL(url);
    text += (await fetchPath(u.pathname + u.search)).text;
  }
  return fromProductLinks(text);
}

async function fromHtml(base, fetchPath) {
  const found = new Map();
  for (const p of ["/collections/all", "/"]) {
    try {
      for (const item of fromProductLinks((await fetchPath(p)).text)) found.set(item.key, item);
    } catch {
      // Try the next public page.
    }
  }
  return [...found.values()];
}

async function readStorefront(source) {
  if (!source.baseUrl) return { ok: false, notes: ["no storefront URL configured"] };
  const base = source.baseUrl.replace(/\/$/, "");
  const notes = [];
  let allowed = () => true;
  try {
    const robots = await get(`${base}/robots.txt`);
    if (robots.ok) allowed = parseRobots(robots.text);
  } catch (err) {
    return { ok: false, notes: [`unreachable: ${err.cause?.code || err.message}`] };
  }
  const fetchPath = async (p) => {
    if (!allowed(p)) throw new Error("disallowed by robots.txt");
    const res = await get(base + p);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  };
  for (const [method, read] of [["products.json", fromShopify], ["sitemap", fromSitemap], ["html", fromHtml]]) {
    try {
      const products = await read(base, fetchPath);
      if (products.length > 0) return { ok: true, method, products, notes };
      notes.push(`${method}: no products found`);
    } catch (err) {
      notes.push(`${method}: ${err instanceof SyntaxError ? "not JSON" : err.cause?.code || err.message}`);
    }
  }
  return { ok: false, notes };
}

async function readInstagram(sources) {
  const user = process.env.IG_USER_ID?.trim();
  const token = process.env.IG_ACCESS_TOKEN?.trim();
  if (!user || !token) return { status: "skipped (IG_USER_ID / IG_ACCESS_TOKEN not set)", accounts: {} };
  if (isInstagramLogin(token)) return { status: "skipped (Business Discovery needs a Facebook Login token)", accounts: {} };
  const accounts = {};
  const notes = [];
  for (const { instagram } of sources.filter((s) => s.instagram)) {
    const fields = `business_discovery.username(${instagram}){followers_count,media_count,media.limit(25){caption,like_count,comments_count,timestamp,permalink,media_type}}`;
    try {
      const qs = new URLSearchParams({ fields, access_token: token });
      const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${user}?${qs}`, { signal: AbortSignal.timeout(30_000) });
      const data = await res.json();
      if (data.error) {
        notes.push(`@${instagram}: ${clean(data.error.message)}`);
        if ([10, 190, 200].includes(data.error.code)) break; // Permission or token problem: same for every handle.
        continue;
      }
      const d = data.business_discovery;
      accounts[instagram] = {
        followers: d.followers_count,
        mediaCount: d.media_count,
        topPosts: (d.media?.data || [])
          .map((m) => ({ caption: clean(m.caption), likes: m.like_count ?? null, comments: m.comments_count ?? null, timestamp: m.timestamp, permalink: m.permalink }))
          .sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0))
          .slice(0, 5),
      };
    } catch (err) {
      notes.push(`@${instagram}: ${clean(err.message)}`);
    }
  }
  return { status: notes.length ? notes.join("; ") : "ok", accounts };
}

function diff(prev, next) {
  const before = new Map((prev || []).map((p) => [p.key, p]));
  const after = new Set(next.map((p) => p.key));
  return {
    added: next.filter((p) => !before.has(p.key)),
    removed: (prev || []).filter((p) => !after.has(p.key)),
    priceChanges: next
      .filter((p) => p.price !== null && before.get(p.key)?.price != null && before.get(p.key).price !== p.price)
      .map((p) => ({ key: p.key, title: p.title, from: before.get(p.key).price, to: p.price })),
  };
}

function tally(values) {
  const out = {};
  for (const v of values) out[v] = (out[v] || 0) + 1;
  return Object.fromEntries(Object.entries(out).sort((a, b) => b[1] - a[1]));
}

const median = (nums) => {
  const s = nums.filter((n) => n !== null).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) * 50) / 100;
};

/** Repeated three-word openings, such as "i dont have". */
function commonOpenings(products) {
  const counts = tally(products.map((p) => normalizePhrase(p.title).split(" ").slice(0, 3).join(" ")).filter((s) => s.split(" ").length === 3));
  return Object.entries(counts).filter(([, n]) => n >= 2).slice(0, 10).map(([opening, count]) => ({ opening, count }));
}

// Titles come from other people's sites, so keep them from being read as Markdown or HTML.
const md = (s) => clean(s).replace(/[\\`*_[\]<>|#]/g, "\\$&");

function writeReport(insights) {
  const L = [`# Competitor brief, ${insights.generatedAt.slice(0, 10)}`, ""];
  L.push("Use these as signals about format, length and price. Do not copy phrases or brand names.", "");
  L.push("| Source | Status | Products | New | Removed | Median price* | Median words |", "| --- | --- | --- | --- | --- | --- | --- |");
  for (const s of insights.sources) {
    L.push(`| ${md(s.name)} | ${s.ok ? `ok (${s.method})` : `no fresh data: ${md(s.notes.join("; "))}`} | ${s.productCount} | ${s.baseline ? "first run" : s.added.length} | ${s.removed.length} | ${s.medianPrice ?? "n/a"} | ${s.medianWords ?? "n/a"} |`);
  }
  L.push("", "\\* In each store's own currency.", "");
  for (const s of insights.sources.filter((x) => x.ok)) {
    L.push(`## ${md(s.name)}`, "");
    if (s.baseline) L.push("First run, so this is the baseline. Changes appear from next week.", "");
    const fresh = s.baseline ? [] : s.added;
    if (fresh.length) L.push("**New products**", "", ...fresh.slice(0, 15).map((p) => `- ${md(p.title)}${p.price ? ` (${p.price})` : ""}`), "");
    if (s.priceChanges.length) L.push("**Price changes**", "", ...s.priceChanges.slice(0, 15).map((p) => `- ${md(p.title)}: ${p.from} → ${p.to}`), "");
    if (!s.baseline && !fresh.length && !s.priceChanges.length) L.push("No new products or price changes.", "");
    if (Object.keys(s.colors).length) L.push(`Colours listed: ${Object.entries(s.colors).map(([c, n]) => `${c} ${n}`).join(", ")}`, "");
  }
  L.push("## Patterns across all tracked products", "");
  const p = insights.patterns;
  if (p.total) {
    L.push(...Object.entries(p.templates).map(([t, n]) => `- \`${t}\`: ${n} (${Math.round((n / p.total) * 100)}%)`));
    if (p.openings.length) L.push("", `Repeated openings: ${p.openings.map((o) => `${md(o.opening)}… ×${o.count}`).join(", ")}`);
  } else L.push("No product data yet.");
  L.push("", "## Instagram (Business Discovery)", "", `Status: ${md(insights.instagram.status)}`, "");
  for (const [handle, a] of Object.entries(insights.instagram.accounts)) {
    L.push(`- @${md(handle)}: ${a.followers ?? "?"} followers, ${a.mediaCount ?? "?"} posts`);
    for (const t of a.topPosts.slice(0, 3)) L.push(`  - ${t.likes ?? "?"} likes, ${t.comments ?? "?"} comments: ${md(t.caption).slice(0, 90)}`);
  }
  fs.writeFileSync(path.join(DIR, "report.md"), `${L.join("\n").trimEnd()}\n`, "utf8");
}

async function main() {
  const sources = loadJson(path.join(DIR, "sources.json")).sources.filter((s) => s.enabled !== false);
  const snapshot = loadJson(SNAPSHOT_PATH, { sources: {} });
  const now = new Date().toISOString();
  const results = [];
  for (const source of sources) {
    const prev = snapshot.sources[source.id];
    const read = await readStorefront(source);
    // Titles derived from URLs differ from real ones, so only compare like with like.
    const comparable = prev && (!read.ok || prev.method === read.method);
    const products = read.ok ? read.products : prev?.products || [];
    const change = read.ok && comparable ? diff(prev.products, products) : { added: [], removed: [], priceChanges: [] };
    if (read.ok) snapshot.sources[source.id] = { fetchedAt: now, method: read.method, products };
    results.push({
      id: source.id, name: source.name, ok: read.ok, method: read.method || null, notes: read.notes,
      baseline: read.ok && !comparable, productCount: products.length, ...change,
      medianPrice: median(products.map((p) => p.price)), medianWords: median(products.map((p) => p.words)),
      colors: tally(products.flatMap((p) => p.colors)),
    });
    console.log(`${source.name}: ${read.ok ? `${products.length} products via ${read.method}` : `no fresh data (${read.notes.join("; ")})`}`);
  }
  const all = sources.flatMap((s) => snapshot.sources[s.id]?.products || []);
  const insights = {
    generatedAt: now,
    sources: results,
    patterns: { total: all.length, templates: tally(all.map((p) => p.template)), openings: commonOpenings(all) },
    instagram: await readInstagram(sources),
  };
  console.log(`Instagram: ${insights.instagram.status}`);
  saveJson(SNAPSHOT_PATH, snapshot);
  saveJson(path.join(DIR, "insights.json"), insights);
  writeReport(insights);
  const ok = results.filter((r) => r.ok);
  if (!ok.length) console.log("::warning title=monitor::No storefront returned data. See automation/competitors/report.md");
  await notifyDiscord(
    `[cold.fax] Competitor brief: ${ok.length}/${results.length} sources read, ` +
    `${ok.reduce((n, r) => n + r.added.length, 0)} new products, ${ok.reduce((n, r) => n + r.priceChanges.length, 0)} price changes.`
  );
}

main().catch(async (err) => {
  console.error(err);
  await notifyDiscord(`[cold.fax] Competitor monitor FAILED: ${err.message}`);
  process.exit(1);
});
