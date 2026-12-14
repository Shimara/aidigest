# Soukromá synchronizace uložených příspěvků (`★`) mezi zařízeními

[← Zpět na hlavní přehled](../README.md)

Když si u příspěvku v aplikaci **AI Daily Digest** klikneš na hvězdičku `☆`, uloží se do záložky **Uložené**. Ve výchozím stavu se ukládá jen lokálně v daném prohlížeči (`localStorage`).

Pro synchronizaci uložených příspěvků napříč více zařízeními (např. MacBooky, Mac Studio, iPhone) aplikace využívá tvůj vlastní **tajný (soukromý) GitHub Gist**. Tvoje uložené položky nikdo jiný nevidí a token zůstává uložený výhradně v tvém prohlížeči.

![Nastavení soukromého syncu přes tajný GitHub Gist](./screenshots/sync-modal.png)

---

## Nastavení krok za krokem

1. Přihlas se na [GitHub](https://github.com/).
2. Vytvoř si osobní token s oprávněním **`gist`**:
   - Pro běžný sync uložených stačí samotné `gist`:
     https://github.com/settings/tokens/new?scopes=gist&description=AI%20Daily%20Digest%20Sync
   - Pro vlastníka repozitáře (aby fungovalo i přímé přidávání vlastních zdrojů jedním klikem v aplikaci) zaškrtni **`gist` + `public_repo`**:
     https://github.com/settings/tokens/new?scopes=gist,public_repo&description=AI%20Daily%20Digest
3. V aplikaci **AI Daily Digest** (`https://shimara.github.io/aidigest/`) otevři v hlavičce nabídku **`⌄`** → **Vlastní zdroje & nastavení**, rozbal dole **Pokročilé: Sync uložených mezi zařízeními**, vlož token do pole **GitHub Personal Access Token** a klikni na **Uložit & synchronizovat**.
   - Aplikace si u tebe na GitHubu sama vytvoří tajný Gist se souborem `ai-daily-digest-bookmarks.json`.
4. Na každém dalším zařízení jen vlož **ten samý token** — aplikace si tvůj tajný Gist automaticky najde a sloučí všechny uložené příspěvky napříč celou historií dnů.

---

## Jak synchronizace funguje na pozadí

- **Okamžité sloučení i mazání:** Uložené položky i odebrání hvězdičky (*tombstones* uchovávané po dobu 90 dnů) se při sloučení porovnávají podle časového razítka, takže se změny mezi zařízeními bezpečně propisují oběma směry.
- **Automatický sync:** Synchronizace se spouští po startu aplikace, 500 ms po uložení nebo odebrání hvězdičky a automaticky při návratu do okna aplikace (s ochranným limitem 60 sekund).
- **Ruční akce:** V rozbalené sekci nastavení jsou k dispozici i tlačítka **Synchronizovat teď** a **Odpojit**.

---

## Úprava oprávnění existujícího tokenu

Pokud už token s `gist` máš a chceš přidat `public_repo` bez přepisování tokenu na ostatních zařízeních:
1. Otevři https://github.com/settings/tokens
2. Klikni na název tokenu, zaškrtni **`public_repo`** a dole potvrď **Update token**.
