# AI Daily Digest — Agent Instructions

This repository powers the daily AI Daily Digest PWA hosted on GitHub Pages (`https://shimara.github.io/aidigest/`).

## Hlavní pravidla vývoje (Lokálně → Kontrola → „Naostro“)

Při jakémkoli vývoji a úpravách aplikace **VŽDY** dodržuj tento postup:

1. **Návrh vs. implementace:** Pokud uživatel chce návrh, názor nebo konzultaci, nejprve pouze popiš návrh a **nesahej do kódu**, dokud implementaci neschválí.
2. **Nejdřív pouze lokálně (žádný automatický push na GitHub):** Veškeré úpravy kódu, UI, stylů, skriptů nebo dokumentace dělej **výhradně lokálně**. Nikdy nespouštěj `git push` z vlastní iniciativy, protože push do `main` okamžitě přepíše veřejnou ostrou aplikaci na GitHub Pages.
3. **Lokální kontrola v aplikaci:** Po úpravě spusť (nebo ověř) lokální server `node scripts/preview.mjs` (`http://127.0.0.1:3456`), aby si uživatel změny zkontroloval lokálně v prohlížeči. Při změně `index.html`, `styles.css` nebo `app.js` vždy navyš `CACHE_NAME` v `sw.js`, aby lokální náhled ani PWA nezůstaly na staré cache.
4. **Nasazení „naostro“ až na pokyn:** Commit a `git push origin main` proveď **teprve po výslovném potvrzení uživatele** po lokální kontrole — uživatel pro nasazení na GitHub používá pokyn **„naostro“** (např. *„dej to naostro“*, *„můžeš naostro“*, *„pushni to“*). Před pushem nejprve proveď `git pull --rebase`, aby nevznikl konflikt s ranním digestem.
5. **Verzování aplikace (`vX.Y` — `v1.0`, `v1.1`, `v1.2`…):**
   - Každé nasazení úprav aplikace (nová featura nebo oprava kódu/UI) „naostro“ zvedne druhé číslo verze o 1 (první číslo jen při zásadním přepsání aplikace).
   - Denní generování digestů (`data/`, `custom-sources.json`) verzi aplikace nezvedá.
   - Při přípravě nové verze spusť `node scripts/release.mjs` (nebo `node scripts/release.mjs major`), což zvedne `VERSION`, `CACHE_NAME` v `sw.js`, `APP_VERSION` v `app.js` a doplní `CHANGELOG.md`.
   - Při nasazení „naostro“ vytvoř k release commitu i git tag (`git tag vX.Y`) a pushni včetně tagů (`git push origin main --tags`).
6. **Výjimka pro ranní automatizaci:** Pravidlo č. 2–5 neomezuje automatický ranní běh *Daily Digest Generation Procedure* níže — když je agent výslovně požádán o vygenerování denního digestu, aktualizuje `data/` (případně `custom-sources.json`) a pushne je rovnou do `main`.

## Daily Digest Generation Procedure

When asked to generate or update today's daily digest:

1. **Fetch central + custom feeds deterministically:**
   ```bash
   node scripts/fetch-feeds.mjs /tmp/fb-feeds.json
   ```
   Check the printed `status` (`"ok"`), `date` (`YYYY-MM-DD` in `Europe/Prague`), `centralSources`, and `stats`. Note: `fetch-feeds.mjs` automatically falls back from `raw.githubusercontent.com` to `gh api` / `api.github.com` if raw GitHub is blocked. If the command exits non-zero or prints `"status": "error"` (`centralErrors` non-empty), **stop and report the fetch error** — never treat a failed fetch as "no new updates".

2. **Resolve any new entries in `custom-sources.json` (`wishlist`):**
   Entries in `wishlist` can be a plain person's name (e.g. `"Simon Willison"`), a website URL (e.g. `"https://simonwillison.net"`), or an X/Twitter profile link (e.g. `"https://x.com/..."`).
   If `customWishlist` in `/tmp/fb-feeds.json` is non-empty:
   - For each entry, research the author or site and identify their **best public AI-focused sources** for a daily digest (official blog / Ghost / Substack / WordPress RSS feed, YouTube channel RSS `https://www.youtube.com/feeds/videos.xml?channel_id=...`, or official web page).
   - Prefer genuine RSS/Atom feeds that return HTTP 200 and carry substantive AI writing/talks. Verify every feed URL with `curl` before saving it.
   - Move each resolved entry from `wishlist` into `authors` in `custom-sources.json` with `{ "name", "role", "site", "sources": [{ "type": "rss"|"youtube"|"web", "label", "url" }] }`.
   - Re-run `node scripts/fetch-feeds.mjs /tmp/fb-feeds.json` so their recent posts are fetched immediately.
   - Also check open GitHub issues labeled `source-suggestion` AND `approved` on `Shimara/aidigest` (if GitHub tools/CLI are available in the remote environment) and treat approved suggestions the same way, closing the issue with a short comment listing the discovered feeds.

3. **Check for content:**
   If `status` is `"ok"`, `centralErrors` is empty, and `xBuilders`, `podcastEpisodes`, `blogPosts`, and `customArticles` are all `0` (and `custom-sources.json` was not modified), make no changes and report that there were no new updates today.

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
   node scripts/push-via-gh.mjs
   ```
   (`push-via-gh.mjs` tries `git push origin main` first and automatically falls back to GitHub Git Data API via `gh api` if `git push` returns HTTP 403 in the cloud VM.)

## Verified Profile Photos (`data/avatars.json`)

Real-person portraits are stored locally under `assets/avatars/<slug>.jpg` (160×160 JPEG) and registered in `data/avatars.json`.
- **Multi-source verification required:** Only add a photo when the person's identity (name + role) and portrait match across at least two independent official sources (e.g., official website, employer/company page, Wikipedia/Wikimedia Commons, or verified GitHub profile).
- **Real photos only:** Never blindly scrape X avatars, cartoons, or logos.
- **Fallback rule:** If verification is uncertain, omit the author from `data/avatars.json` so the UI cleanly displays colored initials.
