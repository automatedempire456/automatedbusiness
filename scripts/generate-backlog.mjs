/**
 * Shirt concept pipeline for cold.fax. No AI service: it combines and scores the phrase
 * banks in automation/phrase-banks.json. Add lines there to get new concepts.
 *
 *   node scripts/generate-backlog.mjs generate [--count 24]   top up drafts and rescore
 *   node scripts/generate-backlog.mjs validate                check backlog.json
 *   node scripts/generate-backlog.mjs promote [--id X] [--apply]
 *
 * To ship a concept, set "status": "approved" and "image" in automation/backlog.json, then
 * promote. It is a dry run without --apply. Pushing the changed catalog.json to main makes
 * the Fourthwall workflow create a LIVE product.
 *
 * Scores are a heuristic for sorting ideas, not a prediction of views or sales. The blocked
 * terms list is not legal clearance: search trademarks before you promote.
 */
import fs from "node:fs";
import path from "node:path";
import { classifyTemplate, countWords, loadJson, normalizePhrase, saveJson } from "./lib/shared.mjs";

// Same copy as the live listings. Delivery and returns match what Fourthwall shows at checkout.
const describeTee = (title) => `Back print tee: "${title}"\n\nSoft ring-spun cotton (153 g/m² / 4.5 oz), unisex classic fit, crisp Printful DTG back print.\n\nFree shipping on 2+ tees, applied automatically at checkout. You save about €7.\n\nMade to order by a local print partner in the US or EU. Estimated delivery: 9–14 days in the US and EU, longer elsewhere. Exact dates show at checkout.\n\nPrint error or defect? Send a photo within 30 days of delivery and we’ll replace or refund it. Made-to-order tees can’t be returned for size or change of mind, except where the law gives you that right (such as 14 days in the EU and UK).`;

const P = (f) => path.resolve("automation", f);
const TEMPLATES = ["at_first", "qa", "ceo_of", "short_warning"];
const STATUSES = ["draft", "approved", "rejected", "promoted"];
const MIN_SCORE = 60;
const INK = { white: "#141413", black: "#EFECE0" };
// Words that belong to the template, not the joke. Ignored when comparing two jokes.
const SCAFFOLD = new Set("a an and the of at first then im i is are you my no but just it to in do".split(" "));

const tokens = (t) => new Set(normalizePhrase(t).replace(/\?/g, " ").split(/\s+/).filter(Boolean));
function jaccard(a, b) {
  const shared = [...a].filter((x) => b.has(x)).length;
  return shared / (a.size + b.size - shared || 1);
}
function similarity(a, b) {
  const [ta, tb] = [tokens(a), tokens(b)];
  const core = (s) => new Set([...s].filter((x) => !SCAFFOLD.has(x)));
  const [ca, cb] = [core(ta), core(tb)];
  const coreSim = ca.size && cb.size ? jaccard(ca, cb) : 0;
  return Math.max(jaccard(ta, tb) >= 0.75 ? 1 : 0, coreSim);
}
function closest(title, others) {
  let best = { sim: 0, title: null };
  for (const o of others) {
    const sim = similarity(title, o);
    if (sim > best.sim) best = { sim, title: o };
  }
  return best;
}

const slugify = (t) => normalizePhrase(t).replace(/\?/g, "").trim().replace(/\s+/g, "-").slice(0, 70).replace(/-$/, "");

/** Splits at the joke's natural pause, then balances lines to about 21 characters. */
function toLines(title, template) {
  let parts = [title];
  if (template === "ceo_of") parts = ["CEO of", title.replace(/^CEO of /i, "")];
  else if (template === "qa") parts = title.split(/(?<=\?)\s+/);
  else parts = title.split(/(?<=[,.])\s+/);
  return parts.flatMap((part) => {
    const words = part.split(" ");
    const count = Math.ceil(part.length / 21);
    const target = part.length / count;
    const lines = [""];
    for (const w of words) {
      const cur = lines[lines.length - 1];
      const fits = Math.abs(`${cur} ${w}`.trim().length - target) <= Math.abs(cur.length - target);
      if (!cur || lines.length === count || fits) lines[lines.length - 1] = `${cur} ${w}`.trim();
      else lines.push(w);
    }
    return lines;
  });
}

function candidates(banks) {
  const pairs = [];
  const { quiet, unhinged } = banks.at_first;
  // Walk the grid diagonally so neighbouring ideas share neither half.
  for (let d = 0; d < unhinged.length; d += 1) {
    quiet.forEach((q, i) => pairs.push(`at first i’m ${q}, then i’m ${unhinged[(i + d) % unhinged.length]}.`));
  }
  return { at_first: pairs, qa: banks.qa, ceo_of: banks.ceo_of, short_warning: banks.short_warning };
}

function scoreConcept(c, ctx) {
  const chars = c.title.length;
  const words = countWords(c.title);
  const longest = Math.max(...c.lines.map((l) => l.length));
  const clamp = (n, max) => Math.round(Math.max(0, Math.min(max, n)));
  const breakdown = {
    // Full marks up to 40 characters, none at 90. Long lines print small.
    readability: clamp(30 * (1 - (chars - 40) / 50) - Math.max(0, longest - 22) * 2, 30),
    wordCount: words >= 4 && words <= 12 ? 20 : clamp(20 - 5 * (words < 4 ? 4 - words : words - 12), 20),
    shareTrigger: clamp(
      (TEMPLATES.includes(c.template) ? 12 : 0) +
      (/\b(you|your|ex|group chat|party|drink|gossip|drunk)\b/i.test(c.title) ? 8 : 0) +
      (/\b(i|i’m|my|me)\b/i.test(c.title) ? 5 : 0) +
      5 * (ctx.templateWeight[c.template] ?? 0.5), 30),
    colorFit: c.color === ctx.neededColor ? 10 : 6,
    originality: clamp(10 * (1 - ctx.nearest.sim), 10),
  };
  return { score: Object.values(breakdown).reduce((a, b) => a + b, 0), scoreBreakdown: breakdown };
}

/** 0 to 1 per template. Our own save+share data wins over competitor frequency. */
function templateWeights() {
  const own = loadJson(P("analytics.json"), {}).rankings?.template || {};
  const rates = Object.entries(own).filter(([, v]) => v.reach > 0);
  if (rates.length >= 2) {
    const max = Math.max(...rates.map(([, v]) => v.score)) || 1;
    return Object.fromEntries(rates.map(([k, v]) => [k, v.score / max]));
  }
  const seen = loadJson(P("competitors/insights.json"), {}).patterns?.templates || {};
  const max = Math.max(0, ...TEMPLATES.map((t) => seen[t] || 0));
  return max ? Object.fromEntries(TEMPLATES.map((t) => [t, (seen[t] || 0) / max])) : {};
}

function context() {
  const catalog = loadJson(P("catalog.json"));
  const banks = loadJson(P("phrase-banks.json"));
  const snapshot = loadJson(P("competitors/snapshot.json"), { sources: {} });
  const competitorTitles = Object.values(snapshot.sources).flatMap((s) => s.products.map((p) => p.title));
  return { catalog, banks, competitorTitles, backlog: loadJson(P("backlog.json"), { concepts: [] }) };
}

const blockedTerm = (title, banks) =>
  banks.blockedTerms.find((t) => ` ${normalizePhrase(title).replace(/\?/g, "")} `.includes(` ${t} `));

function problems(c, { catalog, competitorTitles, banks, backlog }) {
  const errors = [];
  for (const k of ["id", "slug", "title"]) if (!c[k]?.trim?.()) errors.push(`missing ${k}`);
  if (errors.length) return errors;
  if (!STATUSES.includes(c.status)) errors.push(`unknown status "${c.status}"`);
  if (!INK[c.color]) errors.push(`color must be white or black`);
  if (!Array.isArray(c.lines) || !c.lines.length || c.lines.join(" ") !== c.title) errors.push("lines do not join back to the title");
  if (c.status === "promoted" || c.status === "rejected") return errors;
  const term = blockedTerm(c.title, banks);
  if (term) errors.push(`blocked term "${term}"`);
  for (const [label, list, limit] of [
    ["catalog", catalog.map((x) => x.title), 0.5],
    ["competitor", competitorTitles, 0.5],
    ["backlog", backlog.concepts.filter((x) => x !== c && x.status !== "rejected").map((x) => x.title), 0.75],
  ]) {
    const near = closest(c.title, list);
    if (near.sim >= limit) errors.push(`too close to ${label} phrase "${near.title}"`);
  }
  if (catalog.some((x) => x.id === c.id || x.slug === c.slug)) errors.push("id or slug already in catalog");
  return errors;
}

function rescore(ctx) {
  const templateWeight = templateWeights();
  let needed = ctx.catalog.at(-1)?.color === "white" ? "black" : "white";
  for (const c of ctx.backlog.concepts) {
    if (c.status !== "draft" && c.status !== "approved") continue;
    const nearest = closest(c.title, [...ctx.catalog.map((x) => x.title), ...ctx.competitorTitles]);
    Object.assign(c, scoreConcept(c, { templateWeight, nearest, neededColor: needed }));
    needed = c.color === "white" ? "black" : "white";
  }
}

function generate(ctx, count) {
  // A draft can become too close to something a competitor or the catalog added since.
  for (const c of ctx.backlog.concepts.filter((x) => x.status === "draft")) {
    const errors = problems(c, ctx);
    if (!errors.length) continue;
    c.status = "rejected";
    c.rejectedReason = errors.join("; ");
    console.log(`Rejected ${c.id}: ${c.rejectedReason}`);
  }
  const open = () => ctx.backlog.concepts.filter((c) => c.status === "draft" || c.status === "approved");
  const pools = candidates(ctx.banks);
  let color = (open().at(-1) || ctx.catalog.at(-1))?.color === "white" ? "black" : "white";
  let added = 0;
  let round = 0;
  while (open().length < count && TEMPLATES.some((t) => pools[t].length)) {
    // One line per template per round. Shifting the order each round stops a template
    // from always landing on the same shirt colour.
    const order = TEMPLATES.map((_, i) => TEMPLATES[(i + round) % TEMPLATES.length]);
    round += 1;
    for (const t of order) {
      while (pools[t].length && open().length < count) {
        const title = pools[t].shift();
        const slug = slugify(title);
        if (ctx.backlog.concepts.some((c) => c.slug === slug)) continue;
        const concept = {
          id: `prod-bl-${slug.slice(0, 40).replace(/-$/, "")}`, slug, title, template: classifyTemplate(title),
          color, lines: toLines(title, t), status: "draft", image: null,
        };
        if (problems(concept, ctx).length) continue;
        ctx.backlog.concepts.push(concept);
        color = color === "white" ? "black" : "white";
        added += 1;
        break;
      }
    }
  }
  rescore(ctx);
  saveJson(P("backlog.json"), ctx.backlog);
  console.log(`Backlog: ${added} added, ${open().length} open.`);
  if (open().length < count) console.log("Phrase banks are used up. Add lines to automation/phrase-banks.json.");
}

function validate(ctx) {
  let bad = 0;
  const ids = new Set();
  for (const c of ctx.backlog.concepts) {
    const errors = problems(c, ctx);
    if (ids.has(c.id)) errors.push("duplicate id");
    ids.add(c.id);
    if (errors.length) {
      bad += 1;
      console.error(`FAIL ${c.id || c.title}: ${errors.join("; ")}`);
    }
  }
  const n = (s) => ctx.backlog.concepts.filter((c) => c.status === s).length;
  console.log(`Backlog: ${ctx.backlog.concepts.length} concepts (${STATUSES.map((s) => `${n(s)} ${s}`).join(", ")}), ${bad} invalid.`);
  if (bad) process.exitCode = 1;
}

function promote(ctx, { id, apply }) {
  rescore(ctx);
  const chosen = ctx.backlog.concepts.filter((c) => (id ? c.id === id : c.status === "approved"));
  if (!chosen.length) {
    console.log(id ? `No concept with id ${id}.` : "Nothing to promote. Set a concept's status to \"approved\" first.");
    if (id) process.exitCode = 1;
    return;
  }
  const queue = loadJson(P("queue.json"));
  let done = 0;
  for (const c of chosen) {
    const errors = problems(c, ctx);
    if (c.status !== "approved") errors.push(`status is "${c.status}", not "approved"`);
    if (c.score < MIN_SCORE) errors.push(`score ${c.score} is below ${MIN_SCORE}`);
    if (!c.image) errors.push("no image set");
    else if (!/^src\/assets\/images\/[\w.-]+\.(jpe?g|png)$/i.test(c.image)) errors.push("image must be a file in src/assets/images/");
    else if (!fs.existsSync(path.resolve(c.image))) errors.push(`image not found: ${c.image}`);
    else if (ctx.catalog.some((x) => x.image === c.image)) errors.push("image already used by another product");
    if (errors.length) {
      console.error(`SKIP ${c.id}: ${errors.join("; ")}`);
      process.exitCode = 1;
      continue;
    }
    console.log(`${apply ? "PROMOTE" : "WOULD PROMOTE"} ${c.id} | ${c.color} | ${c.score} | ${c.title}`);
    ctx.catalog.push({
      id: c.id, slug: c.slug, title: c.title,
      description: describeTee(c.title),
      color: c.color, priceEur: 26, compareAtEur: 34, image: c.image,
      print: { lines: c.lines, fontStyle: "normal", inkHex: INK[c.color], scaleX: 0.84, lineHeight: 0.96, artboardWidthRatio: 0.88, artboardTopRatio: 0.17 },
    });
    queue.push({
      id: c.id.replace(/^prod-/, "reel-"), image: c.image,
      caption: "Shirt is now available. Link in bio.\n\n#memes #relatable #funny",
      captionVariants: ["Shirt is now available. Link in bio.\n\n#memes #relatable #funny"],
      firstComment: "Shirt is now available. Link in bio.",
      durationSec: 5, posted: false, postCount: 0, postedAt: null, igMediaId: null,
    });
    c.status = "promoted";
    done += 1;
  }
  if (!apply) {
    console.log("Dry run. Nothing written. Add --apply to write catalog.json and queue.json.");
    return;
  }
  if (done) {
    saveJson(P("catalog.json"), ctx.catalog);
    saveJson(P("queue.json"), queue);
    saveJson(P("backlog.json"), ctx.backlog);
    console.log(`${done} promoted. Pushing catalog.json to main creates the live Fourthwall product(s).`);
    console.log("The web app (storeData.ts, reelPresets.ts, exportCanvas.ts) is not updated by this command.");
  }
}

const [mode = "validate", ...args] = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const ctx = context();
if (mode === "generate") generate(ctx, Number(opt("--count")) || 24);
else if (mode === "validate") validate(ctx);
else if (mode === "promote") promote(ctx, { id: opt("--id"), apply: args.includes("--apply") });
else {
  console.error("Usage: generate-backlog.mjs generate | validate | promote [--id X] [--apply]");
  process.exitCode = 1;
}
