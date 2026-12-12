# Follow Builders — Web App (PWA)

Kompaktní webová aplikace ve stylu X/Twitteru pro denní AI Builders Digest.

- **Výchozí jazyk:** Čeština (`CS`) s individuálním přepínačem `CS | EN` na každé kartě pro okamžité zobrazení anglického originálu.
- **Historie po dnech:** Levý panel s archivem všech dnů, šipky `←` / `→`, záložky filtrů a vyhledávání `/`.
- **Cloud-first architektura:** **Antigravity Cloud Automation** jednou denně ráno vygeneruje data do `data/digests/YYYY-MM-DD.json` a pushne do GitHubu → všechna zařízení (Mac, iPhone, iPad, pracovní notebook) čtou z jednoho centrálního zdroje na GitHub Pages.

## Nasazení ve 3 krocích

### 1. Nahraj repozitář na GitHub
Vytvoř na GitHubu nový repozitář `follow-builders-app` (veřejný, pokud chceš bezplatný GitHub Pages na Free plánu; nebo soukromý na GitHub Pro) a pushni tuhle složku:

```bash
cd ~/follow-builders-app
git remote add origin https://github.com/<TVOJE_JMENO>/follow-builders-app.git
git push -u origin main
```

### 2. Zapni GitHub Pages a nainstaluj v Chrome
1. V GitHub repozitáři otevři **Settings → Pages → Build and deployment**.
2. Zvol **Deploy from a branch** → větev `main` → složka `/ (root)` → **Save**.
3. Za cca minutu poběží aplikace na `https://<TVOJE_JMENO>.github.io/follow-builders-app/`.
4. Otevři ji v **Google Chrome** na jakémkoli zařízení a klikni na ikonu **Nainstalovat aplikaci** v adresním řádku (na iPhonu v Safari: *Sdílet → Přidat na plochu*).

### 3. Zapni ranní Antigravity Cloud Automation
1. V **Antigravity Web / App** připoj repozitář `follow-builders-app` a otevři **Automations** (nebo napiš `/automation`).
2. Vlož připravený prompt ze souboru [AUTOMATION_PROMPT.md](./AUTOMATION_PROMPT.md) a aktivuj denní spuštění (např. v 7:30 `Europe/Prague`).
3. Hotovo — každé ráno se v cloudu jednou vygeneruje nový digest a všechna tvoje zařízení ho budou mít okamžitě připravený.

## Lokální náhled

```bash
node scripts/preview.mjs
```
Otevře se na `http://127.0.0.1:3456`.
