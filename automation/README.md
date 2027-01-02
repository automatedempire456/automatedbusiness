# cold.fax: $0 GitHub Actions automation

Everything runs on GitHub's free tier plus free APIs.

## Dashboard

| Job | Who does it | When | Where |
| --- | --- | --- | --- |
| Publish Reels, white/black alternating | Automatic | Daily 14:30 and 18:30 UTC | `autopost-reels.yml` |
| Post the first comment | Automatic | After each Reel | `autopost-reels.yml` |
| Refresh the Meta token | Automatic if `GH_PAT` is set | 1st of the month, 09:00 UTC | `refresh-meta-token.yml` |
| Create Fourthwall products | Automatic | Push to `main` that changes `catalog.json` | `sync-fourthwall.yml` |
| Competitor brief, backlog top-up | Automatic | Mondays 09:00 UTC | `monitor-competitors.yml` |
| Instagram insights and rankings | Automatic | Sundays 10:00 UTC | `ig-insights.yml` |
| Build the TikTok videos and schedule | Automatic | 1st of the month, 07:00 UTC | `tiktok-pack.yml` |
| Swap Fourthwall cover photos | **You**, once per product | After a sync | [`fourthwall-cover-checklist.md`](fourthwall-cover-checklist.md) |
| Pin the first comment | **You**, one tap per Reel | After a post | Instagram app |
| Upload the TikTok pack | **You**, in bulk | Monthly | TikTok Studio |
| Approve new concepts and add a photo | **You** | When you want a new design | `backlog.json` |

The manual jobs exist because Fourthwall's API has no gallery upload, Meta's API has no pin
option, and unaudited TikTok apps can only post private videos.

## GitHub Secrets

| Secret | Needed for | Required? |
| --- | --- | --- |
| `IG_ACCESS_TOKEN` | Reels and insights | Required for Instagram |
| `FOURTHWALL_API_USERNAME`, `FOURTHWALL_API_PASSWORD` | Product creation | Required for Fourthwall |
| `GH_PAT` | Saving the refreshed token | Required for a hands-free refresh |
| `DISCORD_WEBHOOK_URL` | Alerts | Optional |
| `IG_USER_ID`, `META_APP_ID`, `META_APP_SECRET` | Facebook Login tokens only | Optional |

### Which Instagram token

- **Instagram Login (simplest, no Facebook Page):** in the Meta app dashboard, open *Instagram → API setup
  with Instagram business login* and click **Generate token**. Permissions: `instagram_business_basic`,
  `instagram_business_content_publish`, `instagram_business_manage_comments`, `instagram_business_manage_insights`.
- **Facebook Login:** needs a linked Facebook Page and the three optional secrets above. Its only extra is competitor
  Instagram metrics. Permissions: `instagram_basic`, `instagram_content_publish`, `instagram_manage_comments`,
  `instagram_manage_insights`, `pages_show_list`, `pages_read_engagement`.

The scripts detect which kind you saved.

### Before 21 January 2027: move off Graph API v21.0

Meta removes v21.0 on that date. The scripts still default to it. To switch, add a repository
**variable** (not a secret) named `GRAPH_API_VERSION` under *Settings → Secrets and variables →
Actions → Variables*, for example `v25.0`, then run the autopost workflow once by hand.

## Settings in `config.json`

| Key | Effect |
| --- | --- |
| `cooldownDays` | Days before a design can repeat. |
| `captionMode` | `"fixed"` posts `fixedCaption` + `fixedHashtags` every time. `"rotate"` uses each item's `captionVariants` and `hashtagPools`. |
| `defaultFirstComment` | Used when a queue item has no `firstComment`. |
| `prioritizeWinners` | Ranks repeats by saves + shares per reach. Designs that waited twice the cooldown still go first. |

With 38 designs at 2 posts a day, an 18.5-day cooldown leaves about one design eligible at a time, so
`prioritizeWinners` has almost nothing to choose from. Lower `cooldownDays` to about 10 once you have
a few weeks of insights.

`textSpan` on a queue item is the left and right edge of the shirt text in the photo, in pixels. The 3:4
photos lose 25% of their width in a 9:16 Reel, and this keeps the text in frame. Add it to any new photo
whose text fills more than about 70% of the width.

## Locked Fourthwall blank

Every product uses **Gildan Unisex Softstyle T-Shirt, Printful DTG** (`pro_O7Dd4-6JTUuq48NSUd3TMg`, $9.50), priced for
**€20 profit** before payment fees. The sync stops if that blank is missing, renamed or above
`fourthwallMaxBasePriceUsd`. To change it, edit `config.json`; there is no secret or fallback.

Fourthwall can't change the blank of an existing product. If the lock changes, the next sync creates
replacements and records the old IDs under `replaces` in `fourthwall-synced.json`. Each old
listing is archived once its replacement is live, because hidden ones still count toward the plan's 50-product limit.
Restore one from Dashboard → Products → Status: Archived.

## Adding a design

1. Pick a concept in `backlog.json`, or add phrases to `phrase-banks.json` and run `node scripts/generate-backlog.mjs generate`.
2. Search the phrase for trademarks. The built-in blocked list only catches obvious brand names.
3. Save a worn photo in `src/assets/images/`, then set `"image"` and `"status": "approved"` on the concept.
4. Run `node scripts/generate-backlog.mjs promote`, check the output, and repeat with `--apply`.
5. Push to `main`. **This creates a live, published product** and queues the Reel.

`promote` does not update the web app (`storeData.ts`, `reelPresets.ts`, `exportCanvas.ts`).
Backlog scores are a heuristic for sorting ideas, not a sales forecast.

## Commands

```bash
node scripts/autopost-instagram.mjs validate | next | build | publish
node scripts/sync-fourthwall.mjs validate | checklist | list-templates | sync
node scripts/generate-backlog.mjs generate | validate | promote [--id X] [--apply]
node scripts/monitor-competitors.mjs
node scripts/pull-ig-insights.mjs
node scripts/export-tiktok-pack.mjs [--start YYYY-MM-DD] [--limit N]
python3 scripts/render-print-png.py --check-catalog automation/catalog.json automation/fonts
```

The print check needs `PTSerif-Bold.ttf` and `PTSerif-BoldItalic.ttf` in `automation/fonts/`. The sync workflow downloads them.

## Good to know

- This repo is public, so `competitors/` and `analytics.json` are public too.
- Add or remove competitors in `competitors/sources.json`. A blocked site is noted in the report and keeps its last data.
- Check price (**€26**) and colours in Fourthwall after the first sync of any new design.

## First-time setup
1. **Push this project to a PUBLIC GitHub repository** (required so Meta's servers can fetch `automation/out/latest.mp4` over HTTPS — all API keys live safely in GitHub Secrets, never in code).
2. **Switch `@cold.fax` to an Instagram Business account.**
3. **Create a free Meta app** of type Business at `developers.facebook.com` and generate the token described above.
4. **Grab your Fourthwall Open API keys** (`Fourthwall Dashboard → Settings → For Developers`):
   - Copy your Open API **Username** (`FOURTHWALL_API_USERNAME`) and **Password** (`FOURTHWALL_API_PASSWORD`).
5. **Add the GitHub Secrets** listed above (`Repo Settings → Secrets and variables → Actions`).
6. **Run both workflows once:**
   - **Actions → Auto-Sync Products to Fourthwall ($0 API)** → test with `dry_run=true`, then run with `dry_run=false` to auto-create all 38 tees on your store.
   - **Actions → Auto-Post Instagram Reel ($0 Autonomous)** → test with `dry_run=true`, then run with `dry_run=false`.
