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

## Funkce a podrobné návody

Všechny klíčové funkce aplikace — včetně správy vlastních zdrojů a soukromé synchronizace napříč zařízeními — jsou detailně popsané na samostatných podstránkách:

![AI Daily Digest — Nastavení vlastních zdrojů a soukromý sync napříč zařízeními](docs/screenshots/device-mockup.png)

<table width="100%">
  <tr>
    <td width="50%" valign="top">
      <h3><a href="docs/READING.md">📖 Čtení &amp; jazyk EN</a></h3>
      <p>Výchozí čeština, přepínání jednotlivých karet do anglického originálu, Rychlý přehled dne a struktura příspěvků z X, podcastů i blogů.</p>
      <p><a href="docs/READING.md"><strong>Otevřít návod →</strong></a></p>
    </td>
    <td width="50%" valign="top">
      <h3><a href="docs/HISTORY_SEARCH.md">🗂 Archiv, filtry &amp; hledání</a></h3>
      <p>Procházení archivu po dnech, automaticky skrývané prázdné záložky, fulltextové hledání, klávesové zkratky (<code>←</code>, <code>→</code>, <code>/</code>), menu <code>⌄</code> a tmavý/světlý režim.</p>
      <p><a href="docs/HISTORY_SEARCH.md"><strong>Otevřít návod →</strong></a></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3><a href="docs/CUSTOM_SOURCES.md">➕ Vlastní zdroje &amp; návrhy</a></h3>
      <p>Sledování vlastních autorů a blogů nad rámec hlavního feedu, odesílání návrhů přes GitHub Issue i přímý wishlist s ranním AI výběrem RSS.</p>
      <p><a href="docs/CUSTOM_SOURCES.md"><strong>Otevřít návod →</strong></a></p>
    </td>
    <td width="50%" valign="top">
      <h3><a href="docs/SYNC.md">★ Soukromá synchronizace</a></h3>
      <p>Obousměrná synchronizace uložených příspěvků (<code>★</code>) mezi Macy a iPhonem přes tvůj vlastní tajný GitHub Gist bez jakéhokoliv cizího serveru.</p>
      <p><a href="docs/SYNC.md"><strong>Otevřít návod →</strong></a></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3><a href="docs/PWA.md">📲 Instalace PWA &amp; offline</a></h3>
      <p>Instalace jako samostatná aplikace v Chrome a iOS Safari, strategie offline cache v Service Workeru (<code>sw.js</code>) a ruční obnova dat.</p>
      <p><a href="docs/PWA.md"><strong>Otevřít návod →</strong></a></p>
    </td>
    <td width="50%" valign="top">
      <h3><a href="docs/AVATARS.md">🖼 Ověřené profilové fotky</a></h3>
      <p>Pravidlo ověření ze dvou nezávislých oficiálních zdrojů (<code>data/avatars.json</code>), chytrý fallback na iniciály a audit přes <code>audit-avatars.mjs</code>.</p>
      <p><a href="docs/AVATARS.md"><strong>Otevřít návod →</strong></a></p>
    </td>
  </tr>
</table>

---

## Kredit

- Zdrojová data hlavního feedu: **[Follow Builders](https://github.com/zarazhangrui/follow-builders)** (Zara Zhang)
- Rozhraní, česká verze a správa vlastních zdrojů: **[Shimara/aidigest](https://github.com/Shimara/aidigest)**
