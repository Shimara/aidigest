# Antigravity Cloud Automation Prompt

Tento prompt zkopíruj při zakládání nebo aktualizaci cloudové automatizace v **Antigravity Web / App** (`/automation` nebo záložka **Automations**) připojené k GitHub repozitáři `Shimara/aidigest`.

- **Frekvence:** Denně ráno v 8:00 / 9:00 (`Europe/Prague`)
- **Výstup:** Automaticky vyřeší případný `wishlist` v `custom-sources.json`, vygeneruje `data/digests/YYYY-MM-DD.json`, aktualizuje `data/index.json` a pushne do `main` větve → GitHub Pages se ihned aktualizují pro všechny uživatele.

---

```text
Každé ráno (CRON_TZ=Europe/Prague) vygeneruj dnešní AI Daily Digest pro webovou aplikaci v tomto repozitáři podle instrukcí v `AGENTS.md`:

1. Stáhni čerstvé centrální i vlastní feedy spuštěním:
   node scripts/fetch-feeds.mjs /tmp/fb-feeds.json
   Zkontroluj výstupní `date` (YYYY-MM-DD v Europe/Prague) a `stats`.

2. Pokud je `customWishlist` v `/tmp/fb-feeds.json` neprázdný:
   - Pro každou položku dohledej nejlepší veřejné AI zdroje autora (oficiální blog / Ghost / Substack / WordPress RSS, případně YouTube RSS).
   - Každé RSS URL ověř přes `curl` (HTTP 200), přesuň autora z `wishlist` do `authors` v `custom-sources.json` a znovu spusť `node scripts/fetch-feeds.mjs /tmp/fb-feeds.json`.

3. Pokud jsou `xBuilders`, `podcastEpisodes`, `blogPosts` i `customArticles` všechny 0 (a `custom-sources.json` se nezměnil), nic neměň a skonči.

4. Přečti `/tmp/fb-feeds.json`, `data/index.json` a nejnovější soubor v `data/digests/` kvůli přesnému JSON schématu. Neduplikuj články z předchozího dne.

5. Vytvoř (nebo aktualizuj) `data/digests/<date>.json` podle přísných pravidel v `AGENTS.md`:
   - Zero fabrication: použij VÝHRADNĚ fakta, citace a přesná URL z `/tmp/fb-feeds.json`.
   - Každá položka v `items` MUSÍ mít v poli `links` alespoň jedno přesné `url` z feedu.
   - X Builders (`type: "x"`): jen hodnotné příspěvky, celé jméno (`author`) a role z `bio`, bez `@handle`, 2-4 věty česky (`cs`) i anglicky (`en`).
   - Blogy a vlastní zdroje (`type: "blog"`): 2-3 odstavce (`cs` i `en`) s klíčovým sdělením, čísly a praktickým dopadem.
   - Podcasty (`type: "podcast"`): samostatně čitelný 3odstavcový remix (`cs` i `en`), 1větý `takeawayCs`/`takeawayEn` a 1 přímá citace (`quoteCs`/`quoteEn`).
   - Styl češtiny: přirozená, plynulá čeština, běžné tech termíny v angličtině, nikdy nepoužívej dlouhou pomlčku (em-dash).
   - Vyplň `headlineCs`, `headlineEn` a 3-4 odrážky v `highlights` (`cs` + `en`).

6. Ověřené profilové fotky (`data/avatars.json`):
   - Nikdy nepřidávej neověřené fotky ani avatary stažené jen z X. Nového autora bez ověřené shody ze 2 nezávislých zdrojů nech na iniciálách.
   - Volitelně spusť `node scripts/audit-avatars.mjs` pro kontrolu konzistence a přehled autorů bez portrétu.

7. Aktualizuj `data/index.json` (`updatedAt` + upsert záznamu v `days`, seřazeno od nejnovějšího) a ověř validitu všech JSON souborů:
   node -e "JSON.parse(require('fs').readFileSync('data/index.json','utf8')); JSON.parse(require('fs').readFileSync('data/digests/<date>.json','utf8')); JSON.parse(require('fs').readFileSync('custom-sources.json','utf8')); console.log('JSON OK')"

8. Commitni změny (`git add data/ custom-sources.json`) se zprávou `chore(digest): daily AI Daily Digest <date>` a pushni do `main`.
```
