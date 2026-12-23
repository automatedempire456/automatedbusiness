/**
 * Zero-manual Fourthwall Open API Product Uploader for cold.fax
 * Automatically creates physical back-print tee products from automation/catalog.json
 * without uploading a single PNG by hand.
 *
 * Modes:
 *   node scripts/sync-fourthwall.mjs validate        -> checks catalog.json & local state
 *   node scripts/sync-fourthwall.mjs list-templates  -> prints available blank tee template IDs
 *   node scripts/sync-fourthwall.mjs sync            -> uploads new PNGs & creates products
 *
 * Required GitHub Secrets for live sync:
 *   FOURTHWALL_API_USERNAME  From Fourthwall Dashboard -> Settings -> For Developers
 *   FOURTHWALL_API_PASSWORD  From Fourthwall Dashboard -> Settings -> For Developers
 *
 * Optional GitHub Secrets:
 *   FOURTHWALL_TEMPLATE_ID   Preferred blank heavyweight unisex t-shirt template ID
 *   DISCORD_WEBHOOK_URL      Free Discord webhook for sync notifications
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const API_BASE = "https://api.fourthwall.com/open-api/v1.0";
const CATALOG_PATH = path.resolve("automation/catalog.json");
const SYNCED_PATH = path.resolve("automation/fourthwall-synced.json");
const OUT_DIR = path.resolve("automation/out/prints");
const FONT_PATH = path.resolve("automation/fonts/PTSerif-Bold.ttf");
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
  if (!fs.existsSync(FONT_PATH)) {
    throw new Error(`Missing font file: ${FONT_PATH}`);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outPng = path.join(OUT_DIR, `${item.slug}.png`);
  execFileSync(
    "python3",
    [
      path.resolve("scripts/render-print-png.py"),
      JSON.stringify(item.print),
      outPng,
      FONT_PATH,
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
      filename,
      contentType: "image/png",
      size: bytes.length,
    }),
  });

  if (!uploadMeta?.uploadUrl || !uploadMeta?.fileUrl) {
    throw new Error(`Invalid upload-url response: ${JSON.stringify(uploadMeta)}`);
  }

  const putRes = await fetch(uploadMeta.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": "image/png" },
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

async function pickTemplateId(preferredId) {
  if (preferredId && preferredId.trim()) return preferredId.trim();
  const data = await fwFetch("/product-templates");
  const list = Array.isArray(data) ? data : data?.results || data?.templates || [];
  const tee =
    list.find((t) => /heavyweight|oversize|boxy/i.test(t.name || "") && /tee|shirt/i.test(t.name || "")) ||
    list.find((t) => /unisex.*tee|t-shirt|comfort/i.test(t.name || "")) ||
    list[0];
  if (!tee?.id) {
    throw new Error("No product template found in Fourthwall account.");
  }
  console.log(`Auto-selected template: ${tee.name} (${tee.id})`);
  return tee.id;
}

async function main() {
  const mode = process.argv[2] || "sync";
  const catalog = loadJson(CATALOG_PATH, []);
  const synced = loadJson(SYNCED_PATH, {});

  if (mode === "validate") {
    if (!Array.isArray(catalog) || catalog.length === 0) {
      throw new Error("automation/catalog.json is empty.");
    }
    const pending = catalog.filter((item) => !synced[item.id]);
    console.log(`Catalog valid (${catalog.length} products, ${pending.length} pending upload).`);
    return;
  }

  if (mode === "list-templates") {
    const data = await fwFetch("/product-templates");
    const list = Array.isArray(data) ? data : data?.results || data?.templates || [];
    for (const t of list) {
      console.log(`${t.id} | ${t.name || "Untitled"}`);
    }
    return;
  }

  const pending = catalog.filter((item) => !synced[item.id]);
  if (pending.length === 0) {
    console.log("All catalog products are already synced to Fourthwall.");
    return;
  }

  if (DRY_RUN) {
    console.log(`DRY_RUN=true — would create ${pending.length} Fourthwall products:`);
    for (const item of pending) {
      console.log(`  - ${item.id} | ${item.title} | €${item.priceEur}`);
    }
    return;
  }

  const templateId = await pickTemplateId(process.env.FOURTHWALL_TEMPLATE_ID);

  // Deduplicate against live shop product names so re-runs never create duplicates
  const existingData = await fwFetch("/products");
  const existingList = Array.isArray(existingData)
    ? existingData
    : existingData?.results || existingData?.products || [];
  const existingNames = new Set(existingList.map((p) => String(p.name || "").toLowerCase().trim()));

  let createdCount = 0;
  for (const item of pending) {
    if (existingNames.has(item.title.toLowerCase().trim())) {
      console.log(`Skipping existing live product: ${item.title}`);
      synced[item.id] = { skippedExisting: true, syncedAt: new Date().toISOString() };
      saveJson(SYNCED_PATH, synced);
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
        regions: [{ region: "back", imageId }],
      }),
    });

    synced[item.id] = {
      fourthwallProductId: created?.id || null,
      imageId,
      templateId,
      syncedAt: new Date().toISOString(),
    };
    saveJson(SYNCED_PATH, synced);
    createdCount += 1;
    // Respect Fourthwall's 20/min upload-url rate limit
    await new Promise((r) => setTimeout(r, 3500));
  }

  await notifyDiscord(
    `[cold.fax] Fourthwall auto-sync finished: **${createdCount}** new products created.`
  );
}

main().catch(async (err) => {
  console.error(err);
  await notifyDiscord(`[cold.fax] Fourthwall auto-sync FAILED: ${err.message}`);
  process.exit(1);
});
