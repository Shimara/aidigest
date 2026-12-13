# Soukromá synchronizace uložených příspěvků (`★`) mezi zařízeními

Když si u příspěvku v aplikaci **AI Daily Digest** klikneš na hvězdičku `☆`, uloží se do záložky **Uložené**. Ve výchozím stavu se ukládá jen lokálně v daném prohlížeči (`localStorage`).

Pro synchronizaci uložených příspěvků napříč více zařízeními (např. MacBooky, Mac Studio, iPhone) aplikace využívá tvůj vlastní **tajný (soukromý) GitHub Gist**. Tvoje uložené položky nikdo jiný nevidí a token zůstává uložený výhradně v tvém prohlížeči.

## Nastavení krok za krokem

1. Přihlas se na [GitHub](https://github.com/).
2. Vytvoř si osobní token s oprávněním **`gist`**:
   - Pro běžný sync uložených stačí samotné `gist`:
     https://github.com/settings/tokens/new?scopes=gist&description=AI%20Daily%20Digest%20Sync
   - Pro vlastníka repozitáře (aby fungovalo i přímé přidávání vlastních zdrojů jedním klikem v aplikaci) zaškrtni **`gist` + `public_repo`**:
     https://github.com/settings/tokens/new?scopes=gist,public_repo&description=AI%20Daily%20Digest
3. V aplikaci **AI Daily Digest** (`https://shimara.github.io/aidigest/`) klikni vlevo dole na **⚙ Nastavení & Sync**, vlož token do pole **GitHub Personal Access Token** a klikni na **Uložit nastavení**.
   - Aplikace si u tebe na GitHubu sama vytvoří tajný Gist se souborem `follow-builders-bookmarks.json`.
4. Na každém dalším zařízení jen vlož **ten samý token** — aplikace si tvůj tajný Gist automaticky najde a sloučí všechny uložené příspěvky napříč celou historií dnů (včetně mazání odhvězdičkovaných položek).

## Úprava oprávnění existujícího tokenu

Pokud už token s `gist` máš a chceš přidat `public_repo` bez přepisování tokenu na ostatních zařízeních:
1. Otevři https://github.com/settings/tokens
2. Klikni na název tokenu, zaškrtni **`public_repo`** a dole potvrď **Update token**.
