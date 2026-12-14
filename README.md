# AI Daily Digest

**Denní souhrn toho nejdůležitějšího ze světa AI v češtině — přehledně, kompaktně a bez zbytečného šumu.**

👉 **[Otevřít aplikaci AI Daily Digest ↗](https://shimara.github.io/aidigest/)** *(běží přímo v prohlížeči, nic nemusíš instalovat z GitHubu)*

![AI Daily Digest — Hero shot (MacBook Pro + iPhone)](docs/screenshots/hero-shot.png)

---

## O čem to je a odkud pochází obsah

Základ denního přehledu vychází z otevřeného projektu **[Follow Builders](https://github.com/zarazhangrui/follow-builders)** (od Zary Zhang), který sleduje přední AI vývojáře, výzkumníky a zakladatele firem na X, oficiální AI blogy a podcasty — lidi, kteří AI skutečně staví, ne jen přeprodávají hype.

Tento projekt celý digest **zprostředkovává v čistém českém rozhraní**:
- každý den ráno přibude čerstvý přehled v češtině (a u libovolného příspěvku si jedním klikem přepneš **`EN`** na anglický originál),
- u autorů se zobrazují **ověřené reálné portréty** (případně barevné iniciály, pokud profil zatím není ověřený),
- postupně přidávám i **vlastní autory a blogy**, které podle mě stojí ve světě vývoje AI za to sledovat (např. *Peter van Hees* nebo *Felix Rieseberg*),
- **kdokoliv může přímo z aplikace poslat návrh**, koho dalšího do výběru zařadit.

---

## Jak aplikace vypadá v praxi

Aplikace běží na GitHub Pages na adrese **[https://shimara.github.io/aidigest/](https://shimara.github.io/aidigest/)** a je připravená jako **PWA (Progressive Web App)** pro desktop i mobil — podporuje tmavý i světlý režim, archiv po dnech a okamžité vyhledávání.

![AI Daily Digest v Google Chrome — instalace jako Chrome aplikace a světlý režim](docs/screenshots/browser-chrome-pwa.png)

### Rychlá instalace do plochy nebo Docku
- **Google Chrome (macOS / Windows):** V pravé části adresního řádku klikni na **Nainstalovat** *(případně menu `⋮` → **Odeslat, uložit a sdílet** → **Nainstalovat stránku jako aplikaci**)*.
- **iPhone / iPad (Safari):** Klepni na tlačítko **Sdílet** a zvol **Přidat na plochu**.

---

## Vlastní zdroje a synchronizace

Přímo v nabídce **`⌄`** → **Vlastní zdroje & nastavení** můžeš sledovat seznam vlastních autorů, navrhnout nové zdroje jedním klikem nebo si připojit soukromou synchronizaci uložených příspěvků (`★`) přes vlastní tajný GitHub Gist.

![AI Daily Digest — Nastavení vlastních zdrojů a soukromý sync napříč zařízeními](docs/screenshots/device-mockup.png)

---

## Funkce a podrobné návody

Jednotlivé funkce aplikace jsou atomicky popsané na samostatných podstránkách:

| Funkce | Popis | Podstránka |
| :--- | :--- | :--- |
| **Čtení & jazyk `EN`** | Výchozí čeština, přepínání jednotlivých karet do originálu, typy příspěvků (X, podcasty, blogy) a Rychlý přehled dne | [docs/READING.md](docs/READING.md) |
| **Archiv, filtry & hledání** | Procházení historie dnů, automaticky skrývané prázdné záložky, fulltextové vyhledávání, klávesové zkratky (`←`, `→`, `/`) a tmavý/světlý režim | [docs/HISTORY_SEARCH.md](docs/HISTORY_SEARCH.md) |
| **Instalace PWA & offline** | Instalace v Chrome i Safari, chování Service Workeru (`sw.js`), offline cache a ruční obnova dat | [docs/PWA.md](docs/PWA.md) |
| **Vlastní zdroje & návrhy** | Přidání vlastních autorů přes GitHub Issue nebo přímý wishlist v `custom-sources.json` a ranní AI výběr RSS feedů | [docs/CUSTOM_SOURCES.md](docs/CUSTOM_SOURCES.md) |
| **Soukromá synchronizace (`★`)** | Synchronizace uložených příspěvků napříč zařízeními přes tajný GitHub Gist | [docs/SYNC.md](docs/SYNC.md) |
| **Ověřené profilové fotky** | Pravidlo dvou nezávislých zdrojů (`data/avatars.json`), chytrý fallback na iniciály a audit přes `audit-avatars.mjs` | [docs/AVATARS.md](docs/AVATARS.md) |

---

## Kredit

- Zdrojová data hlavního feedu: **[Follow Builders](https://github.com/zarazhangrui/follow-builders)** (Zara Zhang)
- Rozhraní, česká verze a správa vlastních zdrojů: **[Shimara/aidigest](https://github.com/Shimara/aidigest)**
