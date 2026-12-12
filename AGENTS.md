# Follow Builders PWA — Agent Instructions

This repository powers the daily AI Builders Digest PWA hosted on GitHub Pages (`https://shimara.github.io/aidigest/`).

## Daily Digest Generation Procedure

When asked to generate or update today's daily digest:

1. **Fetch central feeds deterministically:**
   ```bash
   node scripts/fetch-feeds.mjs /tmp/fb-feeds.json
   ```
   Check the printed `date` (`YYYY-MM-DD` in `Europe/Prague`) and `stats`. If `xBuilders`, `podcastEpisodes`, and `blogPosts` are all `0`, make no changes and report that there were no new updates today.

2. **Inspect schema & existing history:**
   Read `/tmp/fb-feeds.json`, `data/index.json`, and the most recent file in `data/digests/` to match the exact JSON schema.

3. **Write `data/digests/<date>.json` following these strict rules:**
   - **Zero fabrication:** Use ONLY facts, quotes, bios, and URLs present in `/tmp/fb-feeds.json`. Never invent content, guess job titles, or visit external sites.
   - **Mandatory links:** Every item in `items` MUST include at least one exact `url` copied verbatim from `/tmp/fb-feeds.json` in its `links` array (`{ "label": "...", "url": "..." }`). Omit any item without a valid URL.
   - **X Builders (`type: "x"`):**
     - Include ONLY substantive posts (original takes, technical insights, product/model releases, industry analysis). Skip personal chatter, engagement bait, or vague link-only posts.
     - Set `author` to full name and `role` from the `bio` field. NEVER write `@handles`.
     - Write 2-4 crisp sentences in both Czech (`cs`) and English (`en`).
   - **Official Blogs (`type: "blog"`, when present):**
     - Summarize the core announcement, numbers/benchmarks, and practical impact in 2-3 paragraphs in both `cs` and `en`, using exact `title` and `url`.
   - **Podcasts (`type: "podcast"`, at most 1 episode):**
     - Write a standalone 3-paragraph remix in both `cs` and `en` (no filler like "In this episode" or "the host asks").
     - Populate 1-sentence `takeawayCs` / `takeawayEn` and 1 memorable direct quote (`quoteCs` / `quoteEn`) from the transcript.
     - Use exact `name` (`author`), `title`, and `url` from the JSON.
   - **Czech style:**
     - Natural, fluent, conversational Czech (like a sharp colleague briefing you).
     - Keep standard tech terms in English (`AI`, `LLM`, `API`, `token`, `prompt`, `agent`, `benchmark`, `sandbox`, `evals`, `CI`, `open-source`) and proper nouns in English.
     - NEVER use em-dashes (`—`) in Czech or English.
   - Populate `headlineCs`, `headlineEn`, and 3-4 concise `highlights` (`{ "cs": "...", "en": "..." }`).

4. **Update `data/index.json`:**
   - Update `updatedAt` to current ISO timestamp.
   - Upsert `{ "date": "<date>", "headlineCs": "...", "counts": { "x": N, "podcasts": M, "blogs": K } }` into `days`, sorted newest-first.

5. **Validate JSON:**
   ```bash
   node -e "JSON.parse(require('fs').readFileSync('data/index.json','utf8')); JSON.parse(require('fs').readFileSync('data/digests/<date>.json','utf8')); console.log('JSON OK')"
   ```

6. **Commit & push to `main`:**
   ```bash
   git add data/
   git commit -m "chore(digest): daily AI Builders Digest <date>"
   git push origin main
   ```
