# AI Daily Digest

**Denní souhrn toho nejdůležitějšího ze světa AI v češtině — přehledně, kompaktně a bez zbytečného šumu.**

👉 **[Otevřít aplikaci AI Daily Digest ↗](https://shimara.github.io/aidigest/)** *(funguje přímo v prohlížeči, nic nemusíš instalovat ani stahovat z GitHubu)*

---

## O čem to je a odkud pochází obsah

Základ denního přehledu vychází z otevřeného projektu **[Follow Builders](https://github.com/zarazhangrui/follow-builders)** (od Zary Zhang), který sleduje přední AI vývojáře, výzkumníky a zakladatele firem na X, oficiální AI blogy a podcasty — lidi, kteří AI skutečně staví, ne jen přeprodávají hype.

Tento projekt celý digest **zprostředkovává v přehledném českém rozhraní ve stylu X/Twitteru**:
- každý den ráno přibude čerstvý přehled v přirozené češtině (a u libovolného příspěvku si jedním klikem přepneš `CS | EN` na anglický originál),
- postupně přidávám i další vlastní autory a zdroje, které podle mě stojí ve světě vývoje AI za to sledovat (např. *Peter van Hees*),
- **kdokoliv může přímo z aplikace poslat návrh**, koho dalšího do výběru zařadit.

![AI Daily Digest — hlavní obrazovka v tmavém režimu](docs/screenshots/desktop-dark.png)

---

## Co aplikace umí

- **Výchozí čeština + přepínač `CS | EN` u každé karty** — čteš rychle v češtině, a když tě konkrétní příspěvek zaujme, přepneš si jen ten jeden do anglického originálu.
- **Historie po jednotlivých dnech** — v levém panelu (nebo šipkami `←` / `→`) se můžeš kdykoliv vrátit k předchozím dnům.
- **Rychlé filtry a vyhledávání** — přepínání mezi `Vše`, `X`, `Podcasty`, `Blogy` a `Uložené`, plus okamžité vyhledávání klávesou `/`.
- **Tmavý i světlý režim** a plně responzivní zobrazení pro telefon.

| Světlý režim a přepnutí karty do EN originálu | Mobilní zobrazení |
| :---: | :---: |
| ![Světlý režim s přepínačem EN](docs/screenshots/desktop-light-en.png) | ![Mobilní verze](docs/screenshots/mobile-dark.png) |

---

## Jak aplikaci používat a nainstalovat (Chrome / mobil)

Aplikace běží přímo na GitHub Pages na adrese **[https://shimara.github.io/aidigest/](https://shimara.github.io/aidigest/)** a je připravená jako **PWA (Progressive Web App)** — můžeš si ji nainstalovat jako samostatnou aplikaci bez lišt prohlížeče:

### Google Chrome (macOS / Windows)
1. Otevři **[https://shimara.github.io/aidigest/](https://shimara.github.io/aidigest/)** v Google Chrome.
2. V pravé části adresního řádku klikni na ikonu **Nainstalovat aplikaci** *(případně v menu `⋮` → **Odeslat, uložit a sdílet** → **Nainstalovat stránku jako aplikaci**)*.
3. Aplikace se objeví mezi tvými aplikacemi (na Macu i v Docku / Launchpadu) a otevírá se jako čisté samostatné okno.

### iPhone / iPad (Safari)
1. Otevři **[https://shimara.github.io/aidigest/](https://shimara.github.io/aidigest/)** v Safari.
2. Klepni na tlačítko **Sdílet** a zvol **Přidat na plochu**.

---

## Synchronizace uložených příspěvků (`★`) mezi zařízeními

Když si u příspěvku klikneš na hvězdičku `☆`, uloží se do záložky **Uložené**. Ve výchozím stavu se ukládá jen lokálně v daném prohlížeči.

Pokud chceš mít své uložené příspěvky synchronizované napříč více zařízeními (např. mezi MacBookem, pracovním počítačem a Mac Studiem), stačí si zdarma propojit svůj soukromý **GitHub Gist**. Tvoje uložené položky nikdo jiný nevidí a token zůstává uložený výhradně v tvém prohlížeči:

1. Přihlas se na [GitHub](https://github.com/) (stačí bezplatný účet).
2. Vytvoř si osobní token s oprávněním **`gist`**:
   👉 **[Vytvořit GitHub token pro sync ↗](https://github.com/settings/tokens/new?scopes=gist&description=AI%20Daily%20Digest%20Sync)**
   *(stačí zkontrolovat zaškrtnuté pole `gist`, dole kliknout na **Generate token** a zkopírovat vygenerovaný kód začínající `ghp_...`)*.
3. V aplikaci **AI Daily Digest** klikni vlevo dole na **⚙ Nastavení & Sync**, vlož token do pole **GitHub Personal Access Token** a klikni na **Uložit nastavení**.
   - Aplikace si u tebe na GitHubu sama vytvoří jeden tajný (soukromý) Gist se souborem `follow-builders-bookmarks.json`.
4. Na každém dalším počítači / Macu jen vlož **ten samý token** — aplikace si tvůj tajný Gist automaticky najde a propojí všechny uložené příspěvky napříč celou historií dnů.

![Nastavení vlastních zdrojů a soukromý sync přes GitHub Gist](docs/screenshots/settings-sync.png)

---

## Jak navrhnout další lidi ke sledování

Máš tip na AI vývojáře, výzkumníka, blog nebo podcast, který by v přehledu neměl chybět? Můžeš poslat návrh přímo z aplikace:

1. Otevři **⚙ Nastavení & Sync** v aplikaci **AI Daily Digest**.
2. V sekci **Vlastní zdroje & návrhy autorů** napiš jméno autora, jeho web nebo odkaz na X profil *(každý návrh na nový řádek)*.
3. Klikni na **Odeslat návrh přes GitHub ↗** — otevře se předvyplněný návrh, který stačí odeslat.

Aktuálně přidané vlastní zdroje najdeš přímo v aplikaci i v souboru [`custom-sources.json`](./custom-sources.json).

---

## Kredit

- Zdrojová data hlavního feedu: **[Follow Builders](https://github.com/zarazhangrui/follow-builders)** (Zara Zhang)
- Rozhraní, česká verze a správa vlastních zdrojů: **[Shimara/aidigest](https://github.com/Shimara/aidigest)**
