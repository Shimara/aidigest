# Ověřené profilové fotky (Avataři)

[← Zpět na hlavní přehled](../README.md)

U autorů v denním digestu aplikace zobrazuje reálné profilové portréty uložené lokálně v repozitáři pod `assets/avatars/`. Každá fotka prochází dvoufázovým ověřením, aby se u jména nikdy neobjevil chybný nebo cizí obrázek.

![Mix ověřených portrétů a barevných iniciál v AI Daily Digest](./screenshots/avatars-showcase.png)

---

## Pravidlo dvou nezávislých zdrojů

Registr ověřených portrétů je uložený v [`data/avatars.json`](../data/avatars.json) (aktuálně 16 ověřených autorů). Nový portrét smí být přidán pouze tehdy, když:

1. Jméno, profesní role i vizuální podoba osoby souhlasí napříč **alespoň dvěma nezávislými oficiálními zdroji** (například osobní web autora, ověřený profil na GitHubu, stránka zaměstnavatele nebo Wikipedia / Wikimedia Commons).
2. Jde o **skutečný portrét člověka** (nikoliv slepě stažený obrázek z X, karikatura nebo firemní logo).
3. Obrázek je uložený lokálně jako čtvercový JPEG (`160×160`) pod `assets/avatars/<slug>.jpg`, takže se načítá rychle a spolehlivě bez závislosti na externích službách.

---

## Automatický fallback na iniciály a ikony

Pokud autor v `data/avatars.json` zatím není, nebo se soubor s portrétem nepodaří načíst, rozhraní automaticky přejde na záložní zobrazení:

| Situace | Zobrazení v levém sloupci karty |
| :--- | :--- |
| **Autor má ověřený portrét** | Skutečná profilová fotka (kruh u X, jemně zaoblený čtverec u blogů). |
| **Autor bez záznamu v `avatars.json`** | Barevný kruh s iniciálami odvozenými ze jména autora. |
| **Podcastová karta** | Kruhová ikona mikrofonu **`🎙`**. |
| **Blogová karta bez portrétu autora** | Zaoblený čtverec se symbolem **`✦`**. |

---

## Kontrola konzistence přes `audit-avatars.mjs`

Pro ověření integrity registru slouží skript [`scripts/audit-avatars.mjs`](../scripts/audit-avatars.mjs):

```bash
node scripts/audit-avatars.mjs
```

Skript ověří, že každý záznam v `data/avatars.json` má existující soubor obrázku a alespoň dvě ověřovací URL v poli `verifiedSources`, a zároveň vypíše autory z existujících digestů a `custom-sources.json`, kteří zatím vlastní portrét nemají.
