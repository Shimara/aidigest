# Vlastní zdroje a návrhy nových autorů

[← Zpět na hlavní přehled](../README.md)

Kromě centrálního výběru z projektu **Follow Builders** aplikace sleduje také vlastní autory a blogy zapsané v souboru [`custom-sources.json`](../custom-sources.json) (aktuálně například *Peter van Hees* a *Felix Rieseberg*). Kdokoliv může přímo z aplikace poslat tip na dalšího člověka, blog nebo kanál.

![Nastavení vlastních zdrojů a soukromý sync](./screenshots/device-mockup.png)

---

## Jak poslat návrh jako uživatel aplikace

1. V hlavičce aplikace klikni na menu **`⌄`** a zvol **Vlastní zdroje & nastavení**.
2. V sekci **Sledovaní autoři navíc** uvidíš aktuálně sledované autory (a případné položky čekající na vyřešení).
3. Do pole **Přidat autora nebo web** napiš na jednotlivé řádky jméno autora, odkaz na jeho web nebo profil na X, například:
   ```text
   Simon Willison
   https://x.com/karpathy
   https://www.petervanhees.com
   ```
4. Klikni na **Odeslat návrh přes GitHub ↗** — otevře se předvyplněný GitHub Issue se štítkem `source-suggestion`, který stačí odeslat.

---

## Přímé přidání do fronty (pro vlastníka repozitáře)

Pokud v rozbalovací sekci **Pokročilé: Sync uložených mezi zařízeními** uložíš GitHub Personal Access Token s oprávněním `public_repo` (viz [Soukromá synchronizace uložených](./SYNC.md)):

- Tlačítko v modálu se automaticky přepne na **Přidat ke zpracování AI**.
- Zadané řádky se zapíšou přímo do pole `wishlist` v [`custom-sources.json`](../custom-sources.json) bez nutnosti otevírat GitHub Issue.

---

## Jak se návrh promění v pravidelný zdroj

Při každodenním ranním běhu skript [`scripts/fetch-feeds.mjs`](../scripts/fetch-feeds.mjs) načte obsah `custom-sources.json`. Pokud je ve `wishlist` nový záznam (nebo schválený GitHub Issue se štítkem `approved`), ranní AI agent:

1. Dohledá nejvhodnější veřejné AI zdroje autora (oficiální blog / Ghost / Substack / WordPress RSS nebo YouTube kanál RSS).
2. Ověří dostupnost každého RSS URL (`curl` HTTP 200).
3. Přesune záznam z `wishlist` do `authors` v `custom-sources.json` a začne nové AI články autora zařazovat do denního digestu jako karty typu **`Blog`**.
