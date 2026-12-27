# cold.fax — $0 Autonomous GitHub Actions Automation

This suite runs **2×/day** on GitHub's free tier (2,000 free minutes/month — this uses ~20 minutes/month total).

## What runs automatically
- **`automation/config.json`** — central settings (`mode: "reels" | "feed"`, `loopQueue: true`, `cooldownDays: 18.5`, `durationSec: 5`, and 4 tight 3-tag `hashtagPools` led by `#memes #relatable #funny`).
- **`automation/queue.json`** — all **38 spotless tee designs** (led by 6 raw close-up `@dumbbfax`-style viral tees + 20 viral bestsellers + 12 archive tees), each with 5 rotating `captionVariants`. At 2 posts/day with `cooldownDays: 18.5`, each tee repeats only once every 19 days.
- **`scripts/autopost-instagram.mjs`** — builds a pure static `1080×1920` H.264 MP4 (`faststart`, silent AAC audio, zero overlays) via FFmpeg, publishes via the Instagram Graph API, and automatically posts `firstComment` (`"Shirt is now available. Link in bio."`) right after publishing (pinning requires 1 manual tap in the IG app because Meta's API has no pin flag).
- **`.github/workflows/autopost-reels.yml`** — runs daily at **14:30 UTC (15:30 CET)** and **18:30 UTC (19:30 CET)** with concurrency protection.
- **`.github/workflows/refresh-meta-token.yml`** — refreshes your 60-day Meta token on the **1st of every month** automatically.
- **`.github/workflows/sync-fourthwall.yml`** — zero-manual **Fourthwall Open API** uploader (`automation/catalog.json` → renders `3600×4800` transparent PNGs → uploads & creates back-print products automatically).

## 10-Minute One-Time Setup
1. **Push this project to a PUBLIC GitHub repository** (required so Meta's servers can fetch `automation/out/latest.mp4` over HTTPS — all API keys live safely in GitHub Secrets, never in code).
2. **Switch `@cold.fax` to an Instagram Business account** linked to a free Facebook Page.
3. **Create a free Meta Developer App** at `developers.facebook.com`:
   - Add **Instagram** product and grant `instagram_basic`, `pages_show_list`, `instagram_content_publish`.
   - Copy your numeric **Instagram Business Account ID** (`IG_USER_ID`), 60-day **Access Token** (`IG_ACCESS_TOKEN`), **App ID** (`META_APP_ID`), and **App Secret** (`META_APP_SECRET`).
4. **Grab your Fourthwall Open API keys** (`Fourthwall Dashboard → Settings → For Developers`):
   - Copy your Open API **Username** (`FOURTHWALL_API_USERNAME`) and **Password** (`FOURTHWALL_API_PASSWORD`).
5. **Add GitHub Secrets** (`Repo Settings → Secrets and variables → Actions → New repository secret`):
   - `IG_USER_ID` *(required for Instagram Reels)*
   - `IG_ACCESS_TOKEN` *(required for Instagram Reels)*
   - `FOURTHWALL_API_USERNAME` *(required for auto-uploading products)*
   - `FOURTHWALL_API_PASSWORD` *(required for auto-uploading products)*
   - `FOURTHWALL_TEMPLATE_ID` *(optional — run `list-templates` mode to pick a specific blank tee)*
   - `META_APP_ID` / `META_APP_SECRET` / `GH_PAT` *(for monthly Meta token auto-refresh)*
   - `DISCORD_WEBHOOK_URL` *(optional free Discord webhook for post/sync/error pings)*
6. **Run both workflows once:**
   - **Actions → Auto-Sync Products to Fourthwall ($0 API)** → test with `dry_run=true`, then run with `dry_run=false` to auto-create all 38 tees on your store.
   - **Actions → Auto-Post Instagram Reel ($0 Autonomous)** → test with `dry_run=true`, then run with `dry_run=false`.

## How to add new tees later
1. Add the new entry to `automation/catalog.json` (and `automation/queue.json` for Reels).
2. Commit to `main` — **Fourthwall** and **Instagram Reels** both pick it up automatically.

## Honest boundaries (outside GitHub Actions)
- **TikTok:** Free unaudited personal API apps are restricted to `SELF_ONLY` private videos. For public TikToks at `$0`, either pass TikTok's free developer app audit or bulk-schedule once a month in **TikTok Studio** (`tiktok.com/tiktokstudio`).
- **Fourthwall pricing / publish review:** Products created via `POST /open-api/v1.0/products` default to the template settings — double-check retail price (**€26**) and garment color variants once inside Fourthwall after the first sync.
