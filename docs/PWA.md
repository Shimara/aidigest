# Instalace jako aplikace (PWA) a offline cache

[← Zpět na hlavní přehled](../README.md)

**AI Daily Digest** je postavený jako **Progressive Web App (PWA)** s vlastním manifestem ([`manifest.json`](../manifest.json)) a Service Workerem ([`sw.js`](../sw.js)). Aplikace běží na GitHub Pages na adrese **[https://shimara.github.io/aidigest/](https://shimara.github.io/aidigest/)**, ale můžeš si ji nainstalovat jako samostatnou desktopovou nebo mobilní aplikaci bez lišt prohlížeče.

![AI Daily Digest v Google Chrome — instalace jako Chrome aplikace a světlý režim](./screenshots/browser-chrome-pwa.png)

---

## Google Chrome (macOS / Windows)

1. Otevři **[https://shimara.github.io/aidigest/](https://shimara.github.io/aidigest/)** v prohlížeči Google Chrome.
2. V pravé části adresního řádku klikni na ikonu **Nainstalovat** *(případně v menu `⋮` → **Odeslat, uložit a sdílet** → **Nainstalovat stránku jako aplikaci**)*.
3. Aplikace se uloží mezi tvé aplikace (na macOS i v Docku a Launchpadu) a otevírá se jako čisté samostatné okno.

## iPhone / iPad (Safari)

1. Otevři **[https://shimara.github.io/aidigest/](https://shimara.github.io/aidigest/)** v Safari.
2. Klepni na tlačítko **Sdílet** a zvol **Přidat na plochu**.
3. Aplikace se spouští přes celou obrazovku se systémovou stavovou lištou.

---

## Jak funguje offline cache a obnova dat

- **Rychlý start (App Shell):** Statické soubory rozhraní (`index.html`, `styles.css`, `app.js`, `manifest.json`, `icon.svg`) se kešují přes Service Worker (`sw.js`) strategií *stale-while-revalidate*, takže se aplikace otevírá okamžitě.
- **Čerstvá data se zálohou offline:** Soubory v `data/` a JSON feedy používají strategii *network-first* — při připojení k internetu se vždy načtou aktuální data a průběžně se ukládají do cache pro offline čtení.
- **Externí API mimo cache:** Požadavky na GitHub API (synchronizace Gistu nebo zápis vlastních zdrojů) Service Worker vůbec nezachytává.
- **Ruční obnova:** V horní nabídce **`⌄`** klikni na **Obnovit data** (`↻`), čímž se znovu načtou data ze serveru a spustí synchronizace uložených příspěvků.
