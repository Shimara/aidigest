# Follow Builders — Web App (PWA)

Kompaktní webová aplikace ve stylu X/Twitteru pro denní AI Builders Digest.

- **Výchozí jazyk:** Čeština (`CS`) s individuálním přepínačem `CS | EN` na každé kartě pro okamžité zobrazení anglického originálu.
- **Historie po dnech:** Levý panel s archivem všech dnů, šipky `←` / `→`, záložky filtrů a vyhledávání `/`.
- **Cloud-first architektura:** **Antigravity Cloud Automation** jednou denně ráno vygeneruje data do `data/digests/YYYY-MM-DD.json` a pushne do GitHubu → všechna zařízení (Mac, iPhone, iPad, pracovní notebook) čtou z jednoho centrálního zdroje na GitHub Pages.

## Nasazení ve 3 krocích

### 1. Nahraj repozitář na GitHub
Repozitář je napojený na `git@github.com:Shimara/aidigest.git`.

### 2. Zapni GitHub Pages a nainstaluj v Chrome
1. V GitHub repozitáři (`https://github.com/Shimara/aidigest`) otevři **Settings → Pages → Build and deployment**.
2. Zvol **Deploy from a branch** → větev `main` → složka `/ (root)` → **Save**.
3. Za cca minutu poběží aplikace na `https://shimara.github.io/aidigest/`.
4. Otevři ji v **Google Chrome** na jakémkoli zařízení a klikni na ikonu **Nainstalovat aplikaci** v adresním řádku (na iPhonu v Safari: *Sdílet → Přidat na plochu*).

### 3. Zapni ranní Antigravity Cloud Automation
1. V **Antigravity Web / App** připoj repozitář `Shimara/aidigest` a otevři **Automations** (nebo napiš `/automation`).
2. Vlož připravený prompt ze souboru [AUTOMATION_PROMPT.md](./AUTOMATION_PROMPT.md) a aktivuj denní spuštění (doporučeně v 8:00 nebo 9:00 `Europe/Prague`).
3. Hotovo — každé ráno se v cloudu jednou vygeneruje nový digest a všechna tvoje zařízení ho budou mít okamžitě připravený.

### 4. Soukromý sync uložených příspěvků mezi Macy (GitHub Gist)
1. Vytvoř si na GitHubu jeden osobní token s oprávněním **`gist`**: https://github.com/settings/tokens/new?scopes=gist&description=AI%20Daily%20Digest%20Sync
2. V aplikaci klikni vlevo dole na **Nastavení & Sync**, vlož token a klikni **Uložit & synchronizovat**.
3. Na každém dalším MacBooku / Mac Studiu vlož ten samý token — aplikace si tvůj tajný Gist najde automaticky a synchronizuje uložené příspěvky napříč celou historií.

## Lokální náhled

```bash
node scripts/preview.mjs
```
Otevře se na `http://127.0.0.1:3456`.
