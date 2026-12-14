# Archiv dnů, filtry, vyhledávání a vzhled

[← Zpět na hlavní přehled](../README.md)

Aplikace udržuje denní archiv a umožňuje rychle přeskakovat mezi jednotlivými dny, filtrovat podle typu obsahu nebo okamžitě fulltextově vyhledávat.

---

## Procházení archivu po dnech

- **Desktop:** V levém panelu **Archiv** vidíš chronologický seznam dostupných dnů včetně celkového počtu položek v daném dni (např. `Ne 13. 12. · 11`, `So 12. 12. · 15`).
- **Mobil a tablet:** Pod hlavičkou dne je kompaktní horizontální pruh tlačítek pro přímý výběr dne.
- **Přímé URL odkazy:** Přepnutí dne aktualizuje hash v adrese URL (např. `#2026-12-13`), takže konkrétní den můžeš snadno uložit do záložek nebo nasdílet.

---

## Záložky a okamžité vyhledávání

Nad streamem příspěvků jsou filtrační záložky s počtem položek:

- **`Vše`** — kompletní přehled vybraného dne
- **`X`** — příspěvky stavitelů ze sítě X
- **`Podcasty`** — souhrny AI podcastů
- **`Blogy`** — oficiální blogy a články z vlastních RSS zdrojů
- **`Uložené`** — všechny příspěvky označené hvězdičkou **`★`** napříč historií (včetně tlačítka s datem pro skok zpět do konkrétního dne)

> Prázdné kategorie (například pokud v daném dni nevyšel žádný blog nebo ještě nemáš nic uloženého) se v liště automaticky skrývají, aby rozhraní zůstalo čisté.

Vyhledávací pole (**Hledat…** v pravém panelu na desktopu, případně přes menu **`⌄`** → **Hledat v digestu** na mobilu) okamžitě filtruje podle jména autora, jeho role, titulku, data, hlavní myšlenky i českého a anglického textu.

---

## Klávesové zkratky

| Klávesa | Akce |
| :--- | :--- |
| **`←`** | Přejít na starší den v archivu |
| **`→`** | Přejít na novější den v archivu |
| **`/`** | Aktivovat vyhledávání (na desktopu i na mobilu) |
| **`Esc`** | Zavřít otevřené menu, modál, mobilní vyhledávání nebo opustit textové pole |

---

## Nabídka další možností (`⌄`) a motivy

Pod tlačítkem **`⌄`** v pravém horním rohu hlavičky jsou soustředěné vedlejší akce aplikace:

- **Hledat v digestu** *(na mobilu a tabletu)* — otevře lištu vyhledávání přímo v hlavičce
- **Světlý režim / Tmavý režim** — přepne vzhled aplikace (výchozí je tmavý režim ve stylu X; volba se ukládá do `localStorage` a mění i barvu systémové lišty `theme-color`)
- **Obnovit data** — stáhne čerstvý index dnů a spustí synchronizaci uložených položek
- **Vlastní zdroje & nastavení** — otevře správu vlastních autorů a soukromý sync
- **Stavový řádek v patičce menu** — ukazuje indikátor připojení, čas poslední aktualizace digestu a stav syncu (`Lokálně` nebo `Gist sync`)
