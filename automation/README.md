# cold.fax — $0 Autonomous GitHub Actions Automation

This suite runs **2×/day** on GitHub's free tier (2,000 free minutes/month — this uses ~20 minutes/month total).

## What runs automatically
- **`automation/config.json`** — central settings (`mode: "reels" | "feed"`, `loopQueue: true`, `cooldownDays: 9.5`, `durationSec: 5`, and 4 rotated `hashtagPools`).
- **`automation/queue.json`** — **20 research-backed viral bestseller tees** (modeled on NOFLTRS, dumbfax.shop, WearCaption & Etsy/TikTok Shop top sellers), each with 5 rotating `captionVariants`. At 2 posts/day with `cooldownDays: 9.5`, each tee repeats only once every 10 days across ~360 Reels/6 months with **400 unique caption + hashtag combos**.
- **`scripts/autopost-instagram.mjs`** — builds a pure static `1080×1920` H.264 MP4 (`faststart`, silent AAC audio, zero overlays) via FFmpeg, picks the next rotated caption + hashtag pool, and publishes directly through the Instagram Graph API.
- **`.github/workflows/autopost-reels.yml`** — runs daily at **14:30 UTC (15:30 CET)** and **18:30 UTC (19:30 CET)** with concurrency protection.
- **`.github/workflows/refresh-meta-token.yml`** — refreshes your 60-day Meta token on the **1st of every month** automatically.

## 10-Minute One-Time Setup
1. **Push this project to a PUBLIC GitHub repository** (required so Meta's servers can fetch `automation/out/latest.mp4` over HTTPS — all API keys live safely in GitHub Secrets, never in code).
2. **Switch `@cold.fax` to an Instagram Business account** linked to a free Facebook Page.
3. **Create a free Meta Developer App** at `developers.facebook.com`:
   - Add **Instagram** product and grant `instagram_basic`, `pages_show_list`, `instagram_content_publish`.
   - Copy your numeric **Instagram Business Account ID** (`IG_USER_ID`).
   - Generate a **long-lived 60-day Access Token** (`IG_ACCESS_TOKEN`).
   - Copy **App ID** (`META_APP_ID`) and **App Secret** (`META_APP_SECRET`).
4. **Add GitHub Secrets** (`Repo Settings → Secrets and variables → Actions → New repository secret`):
   - `IG_USER_ID` *(required)*
   - `IG_ACCESS_TOKEN` *(required)*
   - `META_APP_ID` *(for monthly token auto-refresh)*
   - `META_APP_SECRET` *(for monthly token auto-refresh)*
   - `GH_PAT` *(optional fine-grained PAT with `Secrets: Read & Write` so the monthly workflow updates `IG_ACCESS_TOKEN` itself)*
   - `DISCORD_WEBHOOK_URL` *(optional free Discord channel webhook for post/error pings)*
5. **Run a dry test:** Go to **Actions → Auto-Post Instagram Reel → Run workflow**, leave `dry_run` checked (`true`), and verify it builds `latest.mp4` cleanly. Then run with `dry_run: false` for your first live autonomous post.

## How to add new tees later
1. Drop the new `3:4` `.jpg` into `src/assets/images/`.
2. Add one object to `automation/queue.json` with `"posted": false`.
3. Commit — the next scheduled run picks it up automatically.

## Honest boundaries (outside GitHub Actions)
- **TikTok:** Free unaudited personal API apps are restricted to `SELF_ONLY` private videos. For public TikToks at `$0`, either pass TikTok's free developer app audit or bulk-schedule once a month in **TikTok Studio** (`tiktok.com/tiktokstudio`).
- **Fourthwall products:** Uploading physical products stays a 1-time action inside Fourthwall (use **Bio & POD → Upload Fourthwall** in this app for exact `3600×4800` PNG artboards).
