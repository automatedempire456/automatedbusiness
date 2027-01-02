/**
 * Zero-manual Fourthwall Open API Product Uploader for cold.fax
 * Automatically creates physical back-print tee products from automation/catalog.json
 * without uploading a single PNG by hand.
 *
 * Modes:
 *   node scripts/sync-fourthwall.mjs validate        -> checks catalog.json & local state
 *   node scripts/sync-fourthwall.mjs list-templates  -> prints available blank tee template IDs
 *   node scripts/sync-fourthwall.mjs sync            -> uploads new PNGs & creates products
 *   node scripts/sync-fourthwall.mjs checklist       -> writes the manual cover-photo checklist
 *
 * Required GitHub Secrets for live sync:
 *   FOURTHWALL_API_USERNAME  From Fourthwall Dashboard -> Settings -> For Developers
 *   FOURTHWALL_API_PASSWORD  From Fourthwall Dashboard -> Settings -> For Developers
 *
 * The blank, price cap and net profit are locked in automation/config.json.
 *
 * Optional GitHub Secrets:
 *   DISCORD_WEBHOOK_URL      Free Discord webhook for sync notifications
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const API_BASE = "https://api.fourthwall.com/open-api/v1.0";
const CATALOG_PATH = path.resolve("automation/catalog.json");
const SYNCED_PATH = path.resolve("automation/fourthwall-synced.json");
const CHECKLIST_PATH = path.resolve("automation/fourthwall-cover-checklist.md");
const OUT_DIR = path.resolve("automation/out/prints");
const FONT_PATH = path.resolve("automation/fonts/PTSerif-Bold.ttf");
const FONT_ITALIC_PATH = path.resolve("automation/fonts/PTSerif-BoldItalic.ttf");
const CONFIG = JSON.parse(fs.readFileSync(path.resolve("automation/config.json"), "utf8"));
const DRY_RUN = process.env.DRY_RUN === "true";

function loadJson(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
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

function authHeader() {
  const user = requireEnv("FOURTHWALL_API_USERNAME");
  const pass = requireEnv("FOURTHWALL_API_PASSWORD");
  return `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}`;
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

async function fwFetch(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      Authorization: authHeader(),
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`Fourthwall ${options.method || "GET"} ${endpoint} failed (${res.status}): ${text}`);
  }
  return data;
}

function ensurePngRendered(item) {
  const chosenFont =
    item.print?.fontStyle === "italic" ? FONT_ITALIC_PATH : FONT_PATH;
  if (!fs.existsSync(chosenFont)) {
    throw new Error(`Missing font file: ${chosenFont}`);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outPng = path.join(OUT_DIR, `${item.slug}.png`);
  execFileSync(
    "python3",
    [
      path.resolve("scripts/render-print-png.py"),
      JSON.stringify(item.print),
      outPng,
      chosenFont,
    ],
    { stdio: "inherit" }
  );
  return outPng;
}

async function uploadArtworkAndGetImageId(pngPath, filename) {
  const bytes = fs.readFileSync(pngPath);
  const uploadMeta = await fwFetch("/media/upload-url", {
    method: "POST",
    body: JSON.stringify({
      fileName: filename,
      contentType: "image/png",
      size: bytes.length,
    }),
  });

  if (!uploadMeta?.uploadUrl || !uploadMeta?.fileUrl) {
    throw new Error(`Invalid upload-url response: ${JSON.stringify(uploadMeta)}`);
  }

  const putRes = await fetch(uploadMeta.uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "image/png",
      "x-goog-content-length-range": `0,${bytes.length}`,
    },
    body: bytes,
  });
  if (!putRes.ok) {
    throw new Error(`PUT to pre-signed uploadUrl failed (${putRes.status})`);
  }

  const registered = await fwFetch("/media/images", {
    method: "POST",
    body: JSON.stringify({
      fileUrl: uploadMeta.fileUrl,
      width: 3600,
      height: 4800,
    }),
  });

  const imageId = registered?.id || registered?.imageId;
  if (!imageId) {
    throw new Error(`Missing imageId in /media/images response: ${JSON.stringify(registered)}`);
  }
  return imageId;
}

/**
 * Every product uses the one blank set in automation/config.json. There is no fallback:
 * if it is missing, renamed or above the price cap, nothing is created.
 */
async function loadLockedTemplate() {
  const { fourthwallTemplateId: id, fourthwallTemplateName: name, fourthwallMaxBasePriceUsd: cap } = CONFIG;
  const tpl = (await listTemplates()).find((t) => t.productId === id);
  if (!tpl) throw new Error(`STOP: locked blank ${id} is not available.`);
  if (tpl.name.trim() !== name) throw new Error(`STOP: ${id} is now "${tpl.name}", expected "${name}".`);
  const { amount, currency } = tpl.basePrice || {};
  if (currency !== "USD" || !(amount > 0) || amount > cap) {
    throw new Error(`STOP: ${name} costs ${amount} ${currency}, above the $${cap} cap.`);
  }
  const res = await fetch("https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD");
  const rate = (await res.json())?.rates?.USD;
  if (!(rate > 0.5 && rate < 2)) throw new Error("Could not read a sane EUR/USD exchange rate.");
  const profitMargin = Math.round(CONFIG.targetNetProfitEur * rate * 100) / 100;
  const retail = amount + profitMargin;
  console.log(
    `BLANK ${tpl.name} | ${id} | base $${amount} | margin $${profitMargin} (€${CONFIG.targetNetProfitEur} at ${rate}) | retail $${retail.toFixed(2)} / €${(retail / rate).toFixed(2)}`
  );
  return { templateId: id, profitMargin };
}

async function listTemplates() {
  const all = [];
  for (let page = 1; ; page += 1) {
    const data = await fwFetch(`/product-templates/page/${page}`);
    const results = data?.results || [];
    all.push(...results);
    if (results.length === 0 || all.length >= (data?.total || 0)) return all;
  }
}

// Ignores case, spacing and punctuation, so "a. b." and "A B" count as the same design.
const nameKey = (name) => String(name || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

// The endpoint returns 20 products per page by default, so read every page.
async function listLiveProducts() {
  const all = [];
  for (let page = 0; page < 100; page += 1) {
    const data = await fwFetch(`/products?page=${page}&size=100`);
    const results = Array.isArray(data) ? data : data?.results || data?.products || [];
    all.push(...results);
    if (Array.isArray(data) || results.length === 0) break;
    if (data?.totalPages !== undefined ? page + 1 >= data.totalPages : results.length < 100) break;
  }
  return all;
}

const findByName = (live, item, exceptId) =>
  live.find((p) => nameKey(p.name) === nameKey(item.title) && p.id !== exceptId);

/** New items, plus products made on a different blank, which the API can only replace. */
const needsProduct = (item, synced) => synced[item.id]?.templateId !== CONFIG.fourthwallTemplateId;

/**
 * Archives the product an entry replaced, which frees a slot under the plan's product limit.
 * Runs only when the replacement is live under the same name. Undo: Dashboard → Products → Archived.
 */
async function archiveReplaced(item, synced) {
  const entry = synced[item.id];
  if (!entry?.replaces || entry.replacedArchived || entry.templateId !== CONFIG.fourthwallTemplateId) return;
  const [now, old] = [await fwFetch(`/products/${entry.fourthwallProductId}`), await fwFetch(`/products/${entry.replaces}`)];
  const isLive = now?.state?.type === "AVAILABLE" && now?.access?.type === "PUBLIC";
  if (!isLive || now.id === old?.id || nameKey(now.name) !== nameKey(old?.name)) {
    console.log(`::warning::Kept ${entry.replaces}: its replacement for "${item.title}" is not confirmed live.`);
    return;
  }
  await fwFetch(`/products/${entry.replaces}`, { method: "DELETE" });
  entry.replacedArchived = true;
  saveJson(SYNCED_PATH, synced);
  console.log(`Archived old listing ${entry.replaces} (${item.title})`);
}

function writeCoverChecklist(catalog, synced) {
  const done = new Set(
    (fs.existsSync(CHECKLIST_PATH) ? fs.readFileSync(CHECKLIST_PATH, "utf8") : "")
      .split("\n")
      .filter((l) => /^\| \[x\]/i.test(l))
      // Keyed on the product ID, so a replaced product needs its cover again.
      .map((l) => l.match(/`([0-9a-f-]{36})`/)?.[1])
  );
  const rows = catalog
    .filter((item) => synced[item.id])
    .map((item) => {
      const id = synced[item.id].fourthwallProductId;
      const title = item.title.replace(/\|/g, "\\|");
      return `| [${done.has(id) ? "x" : " "}] | ${title} | ${item.color} | ${id ? `\`${id}\`` : "not recorded, search by title"} | [${path.basename(item.image)}](../${item.image}) | \`${item.id}\` |`;
    });
  fs.writeFileSync(
    CHECKLIST_PATH,
    `# Fourthwall cover photos: one-time manual checklist

Fourthwall's API cannot upload custom gallery photos, so each cover is swapped by hand.

1. Open **Fourthwall Dashboard → Products** and pick the product.
2. Go to **Photography & design**, upload the matching photo and drag it to first position.
3. On new products, drag the second photo (flat back view with the print cut off) to the end of **Inactive photos**.
   It is a Fourthwall preview fault; the print itself is fine.
4. Mark the row \`[x]\`. Ticks are kept when this file is regenerated.

| Done | Product | Shirt | Fourthwall ID | Cover photo | Catalog ID |
| --- | --- | --- | --- | --- | --- |
${rows.join("\n")}
`,
    "utf8"
  );
  console.log(`Wrote ${path.relative(process.cwd(), CHECKLIST_PATH)} (${rows.length} products).`);
}

// Products matched by name before IDs were stored have none; fill them in from the live shop.
function backfillProductIds(catalog, synced, live) {
  let changed = false;
  for (const item of catalog) {
    const entry = synced[item.id];
    const liveId = findByName(live, item)?.id;
    if (entry && !entry.fourthwallProductId && liveId) {
      entry.fourthwallProductId = liveId;
      changed = true;
    }
  }
  if (changed) saveJson(SYNCED_PATH, synced);
}

async function main() {
  const mode = process.argv[2] || "sync";
  const catalog = loadJson(CATALOG_PATH, []);
  const synced = loadJson(SYNCED_PATH, {});

  if (mode === "validate") {
    if (!Array.isArray(catalog) || catalog.length === 0) {
      throw new Error("automation/catalog.json is empty.");
    }
    const pending = catalog.filter((item) => needsProduct(item, synced));
    console.log(`Catalog valid (${catalog.length} products, ${pending.length} pending upload).`);
    console.log(
      `lockedTemplate=${CONFIG.fourthwallTemplateId} (${CONFIG.fourthwallTemplateName}), maxBase=$${CONFIG.fourthwallMaxBasePriceUsd}, targetNetProfit=€${CONFIG.targetNetProfitEur}`
    );
    return;
  }

  if (mode === "checklist") {
    writeCoverChecklist(catalog, synced);
    return;
  }

  if (mode === "list-templates") {
    for (const t of await listTemplates()) {
      console.log(`${t.productId} | ${t.brand} | ${t.name} | ${t.basePrice?.amount} ${t.basePrice?.currency}`);
    }
    return;
  }

  const pending = catalog.filter((item) => needsProduct(item, synced));
  if (pending.length === 0) {
    console.log("All catalog products are already synced to Fourthwall.");
    if (!DRY_RUN && process.env.FOURTHWALL_API_USERNAME?.trim()) {
      backfillProductIds(catalog, synced, await listLiveProducts());
      for (const item of catalog) await archiveReplaced(item, synced);
    }
    if (!DRY_RUN) writeCoverChecklist(catalog, synced);
    return;
  }

  if (DRY_RUN) {
    console.log(`DRY_RUN=true — would create ${pending.length} Fourthwall products:`);
    for (const item of pending) {
      console.log(`  - ${item.id} | ${item.title}${synced[item.id] ? " (replaces a product on another blank)" : ""}`);
    }
    return;
  }

  const { templateId, profitMargin } = await loadLockedTemplate();

  for (const item of catalog) await archiveReplaced(item, synced);

  // Deduplicate against live shop product names so re-runs never create duplicates
  const live = await listLiveProducts();
  backfillProductIds(catalog, synced, live);

  let createdCount = 0;
  for (const item of pending.slice(0, Number(process.env.SYNC_LIMIT) || pending.length)) {
    const previousId = synced[item.id]?.fourthwallProductId;
    const existing = findByName(live, item, previousId);
    if (existing) {
      // Its blank can't be read through the API, so a person has to check it.
      console.log(`::warning::"${item.title}" already exists as ${existing.id}. Nothing created. Check its blank by hand.`);
      continue;
    }

    console.log(`Rendering 3600x4800 PNG for ${item.id}...`);
    const pngPath = ensurePngRendered(item);
    console.log(`Uploading artwork to Fourthwall media library...`);
    const imageId = await uploadArtworkAndGetImageId(pngPath, `coldfax-${item.slug}.png`);

    console.log(`Creating product: ${item.title}`);
    const created = await fwFetch("/products", {
      method: "POST",
      body: JSON.stringify({
        type: "design",
        name: item.title,
        description: item.description,
        productTemplateId: templateId,
        colors: [item.color === "white" ? "White" : "Black"],
        regions: [{ region: "back", imageId, placementStrategy: CONFIG.fourthwallPlacementStrategy }],
        profitMargin,
        publishOnCreate: true,
      }),
    });

    synced[item.id] = {
      fourthwallProductId: created?.productId || null,
      imageId,
      templateId,
      syncedAt: new Date().toISOString(),
      ...(previousId && { replaces: previousId }),
    };
    saveJson(SYNCED_PATH, synced);
    await archiveReplaced(item, synced);
    createdCount += 1;
    if (createdCount === 1 && created?.productId) {
      const p = await fwFetch(`/products/${created.productId}`).catch((e) => ({ error: e.message }));
      const v = p?.variants || [];
      console.log("CHECK", JSON.stringify({ name: p?.name, state: p?.state, access: p?.access, error: p?.error,
        variants: v.length, sample: v.slice(0, 8).map((x) => [x.name, x.unitPrice]), mockup: created.images?.[0]?.url }));
    }
    // Respect Fourthwall's 5/min product creation rate limit
    await new Promise((r) => setTimeout(r, 13000));
  }

  writeCoverChecklist(catalog, synced);
  await notifyDiscord(
    `[cold.fax] Fourthwall auto-sync finished: **${createdCount}** new products created.`
  );
}

main().catch(async (err) => {
  console.error(err);
  await notifyDiscord(`[cold.fax] Fourthwall auto-sync FAILED: ${err.message}`);
  process.exit(1);
});
