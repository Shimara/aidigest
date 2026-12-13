# AI Daily Digest — Agent Instructions

This repository powers the daily AI Daily Digest PWA hosted on GitHub Pages (`https://shimara.github.io/aidigest/`).

## Daily Digest Generation Procedure

When asked to generate or update today's daily digest:

1. **Fetch central + custom feeds deterministically:**
   ```bash
   node scripts/fetch-feeds.mjs /tmp/fb-feeds.json
   ```
   Check the printed `date` (`YYYY-MM-DD` in `Europe/Prague`) and `stats`.

2. **Resolve any new entries in `custom-sources.json` (`wishlist`):**
   Entries in `wishlist` can be a plain person's name (e.g. `"Simon Willison"`), a website URL (e.g. `"https://simonwillison.net"`), or an X/Twitter profile link (e.g. `"https://x.com/..."`).
   If `customWishlist` in `/tmp/fb-feeds.json` is non-empty:
   - For each entry, research the author or site and identify their **best public AI-focused sources** for a daily digest (official blog / Ghost / Substack / WordPress RSS feed, YouTube channel RSS `https://www.youtube.com/feeds/videos.xml?channel_id=...`, or official web page).
   - Prefer genuine RSS/Atom feeds that return HTTP 200 and carry substantive AI writing/talks. Verify every feed URL with `curl` before saving it.
   - Move each resolved entry from `wishlist` into `authors` in `custom-sources.json` with `{ "name", "role", "site", "sources": [{ "type": "rss"|"youtube"|"web", "label", "url" }] }`.
   - Re-run `node scripts/fetch-feeds.mjs /tmp/fb-feeds.json` so their recent posts are fetched immediately.
   - Also check open GitHub issues labeled `source-suggestion` AND `approved` on `Shimara/aidigest` (if GitHub tools/CLI are available in the remote environment) and treat approved suggestions the same way, closing the issue with a short comment listing the discovered feeds.

3. **Check for content:**
   If `xBuilders`, `podcastEpisodes`, `blogPosts`, and `customArticles` are all `0` (and `custom-sources.json` was not modified), make no changes and report that there were no new updates today.

4. **Inspect schema & existing history:**
   Read `/tmp/fb-feeds.json`, `data/index.json`, and the most recent file in `data/digests/` to match the exact JSON schema. Avoid duplicating any custom article URL that already appeared in the previous day's digest JSON.

5. **Write `data/digests/<date>.json` following these strict rules:**
   - **Zero fabrication:** Use ONLY facts, quotes, bios, and URLs present in `/tmp/fb-feeds.json`. Never invent content, guess job titles, or fabricate links.
   - **Mandatory links:** Every item in `items` MUST include at least one exact `url` copied verbatim from `/tmp/fb-feeds.json` in its `links` array (`{ "label": "...", "url": "..." }`). Omit any item without a valid URL.
   - **X Builders (`type: "x"`):**
     - Include ONLY substantive posts (original takes, technical insights, product/model releases, industry analysis). Skip personal chatter, engagement bait, or vague link-only posts.
     - Set `author` to full name and `role` from the `bio` field. NEVER write `@handles`.
     - Write 2-4 crisp sentences in both Czech (`cs`) and English (`en`).
   - **Official Blogs & Custom Articles (`type: "blog"`):**
     - Process both `blogs` and `customArticles` (with `contentType: "blog"`).
     - Summarize the core announcement, argument, numbers/benchmarks, and practical takeaway in 2-3 paragraphs in both `cs` and `en`, using exact `author`, `role`, `title`, and `url`.
   - **Podcasts (`type: "podcast"`):**
     - Write a standalone 3-paragraph remix in both `cs` and `en` (no filler like "In this episode" or "the host asks").
     - Populate 1-sentence `takeawayCs` / `takeawayEn` and 1 memorable direct quote (`quoteCs` / `quoteEn`) from the transcript.
     - Use exact `name` (`author`), `title`, and `url` from the JSON.
   - **Czech style:**
     - Natural, fluent, conversational Czech (like a sharp colleague briefing you).
     - Keep standard tech terms in English (`AI`, `LLM`, `API`, `token`, `prompt`, `agent`, `benchmark`, `sandbox`, `evals`, `CI`, `open-source`) and proper nouns in English.
     - NEVER use em-dashes (`—`) in Czech or English.
   - Populate `headlineCs`, `headlineEn`, and 3-4 concise `highlights` (`{ "cs": "...", "en": "..." }`).

6. **Update `data/index.json`:**
   - Update `updatedAt` to current ISO timestamp.
   - Upsert `{ "date": "<date>", "headlineCs": "...", "counts": { "x": N, "podcasts": M, "blogs": K } }` into `days`, sorted newest-first.

7. **Validate JSON:**
   ```bash
   node -e "JSON.parse(require('fs').readFileSync('data/index.json','utf8')); JSON.parse(require('fs').readFileSync('data/digests/<date>.json','utf8')); JSON.parse(require('fs').readFileSync('custom-sources.json','utf8')); console.log('JSON OK')"
   ```

8. **Commit & push to `main`:**
   ```bash
   git add data/ custom-sources.json
   git commit -m "chore(digest): daily AI Daily Digest <date>"
   git push origin main
   ```

## Verified Profile Photos (`data/avatars.json`)

Real-person portraits are stored locally under `assets/avatars/<slug>.jpg` (160×160 JPEG) and registered in `data/avatars.json`.
- **Multi-source verification required:** Only add a photo when the person's identity (name + role) and portrait match across at least two independent official sources (e.g., official website, employer/company page, Wikipedia/Wikimedia Commons, or verified GitHub profile).
- **Real photos only:** Never blindly scrape X avatars, cartoons, or logos.
- **Fallback rule:** If verification is uncertain, omit the author from `data/avatars.json` so the UI cleanly displays colored initials.
