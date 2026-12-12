# Antigravity Cloud Automation Prompt (Varianta B)

Tento prompt zkopíruj při zakládání cloudové automatizace v **Antigravity Web / App** (`/automation` nebo záložka **Automations**) připojené k tvému GitHub repozitáři `follow-builders-app`.

- **Frekvence:** Denně v 7:30 (`Europe/Prague`)
- **Výstup:** Automaticky vygeneruje `data/digests/YYYY-MM-DD.json`, aktualizuje `data/index.json` a pushne do `main` větve → GitHub Pages se ihned aktualizují pro všechna tvoje zařízení.

---

```text
Každé ráno v 7:30 (CRON_TZ=Europe/Prague) vygeneruj dnešní AI Builders Digest pro webovou aplikaci v tomto repozitáři:

1. Stáhni čerstvé feedy spuštěním:
   node scripts/fetch-feeds.mjs /tmp/fb-feeds.json
   Zkontroluj výstupní `date` (YYYY-MM-DD v Europe/Prague) a `stats`. Pokud jsou `xBuilders`, `podcastEpisodes` i `blogPosts` všechny 0, nic neměň a skonči.

2. Přečti `/tmp/fb-feeds.json` a zkontroluj existující `data/index.json` a poslední soubor v `data/digests/` pro dodržení přesného JSON schématu.

3. Vytvoř (nebo aktualizuj) `data/digests/<date>.json` podle těchto přísných pravidel:
   - Použij VÝHRADNĚ fakta, citace a přesná URL z `/tmp/fb-feeds.json`. Nic nevymýšlej, nehádej pracovní pozice a nenavštěvuj externí weby.
   - Každá položka v poli `items` MUSÍ mít v poli `links` alespoň jedno přesné `url` z feedu. Položky bez URL nezařazuj.
   - X Builders (`type: "x"`):
     - Vyber jen hodnotné příspěvky (originální názory, technické postřehy, novinky o produktech/modelech, analýzy). Přeskoč běžné osobní posty, prázdné promo a vtipy bez kontextu.
     - Použij celé jméno (`author`) a roli/firmu z pole `bio` (`role`). Nikdy nepoužívej `@handle`.
     - Napiš 2 až 4 výstižné věty česky (`cs`) a anglicky (`en`).
   - Oficiální blogy (`type: "blog"`, pokud existují):
     - Shrň klíčové oznámení, čísla/benchmarky a praktický dopad do 2 až 3 odstavců v poli `cs` i `en`, uveď přesný `title` a `url`.
   - Podcasty (`type: "podcast"`, max 1 epizoda, pokud existuje):
     - Napiš samostatně čitelný remix do 3 kompaktních odstavců (`cs` a `en`) bez frází jako "v této epizodě" nebo "moderátor se ptá".
     - Vyplň 1věté `takeawayCs` / `takeawayEn` a 1 silnou přímou citaci z přepisu (`quoteCs` / `quoteEn`).
     - Použij přesné `name`, `title` a `url` z JSONu.
   - Překlad do češtiny:
     - Přirozená, čtivá čeština (jako když ti píše kolega z oboru).
     - Běžné technické termíny (AI, LLM, API, token, prompt, agent, benchmark, sandbox, evals, CI, open-source) i vlastní jména nech v angličtině.
     - Nikdy nepoužívej dlouhé pomlčky (em-dash).
   - Doplň krátký `headlineCs` / `headlineEn` a 3 až 4 odrážky v `highlights` (`cs` + `en`).

4. Aktualizuj `data/index.json`:
   - Nastav `updatedAt` na aktuální ISO čas.
   - Přidej dnešní záznam `{ date, headlineCs, counts: { x, podcasts, blogs } }` (případně nahraď existující záznam pro stejné `date`) a nech `days` seřazené od nejnovějšího po nejstarší.

5. Ověř validitu JSON souborů (`node -e "JSON.parse(require('fs').readFileSync('data/index.json','utf8')); JSON.parse(require('fs').readFileSync('data/digests/<date>.json','utf8'))"`).

6. Commitni změny v `data/` se zprávou `chore(digest): daily AI Builders Digest <date>` a pushni do větve `main`.
```
