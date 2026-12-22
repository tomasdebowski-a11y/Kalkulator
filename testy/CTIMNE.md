# Testy bolusového kalkulátoru

Dávka se počítá jen v souboru `vypocet.js`. Vzhled a tlačítka jsou v `index.html`.
Aplikace v telefonu používá jediný soubor `index.html`, výpočet je do něj vložený.

## Jak měnit výpočet
1. Uprav `vypocet.js` (nikdy ne vloženou část v `index.html`).
2. `node testy/vloz.js` vloží výpočet do `index.html`.
3. Spusť testy níže. Všechny musí projít.
4. V `sw.js` zvyš číslo `CACHE` a v `index.html` číslo verze.

## Testy
| Příkaz | Co hlídá |
|---|---|
| `node --test testy/vypocet.test.js` | samotný výpočet: vzorové dávky, ruční příklady, pravidla, která musí platit vždy |
| `node testy/porovnani.js origin/main` | s vypnutými novinkami dává nová verze stejné dávky a texty jako vydaná (přes 20 000 zadání) |
| `node testy/prohlizec-zadani.js` | překlepy, potvrzení, hypo, deník, rozvržení na displeji |
| `node testy/prohlizec-bazal-nastaveni.js` | dávka bazálu a čísla v Nastavení |
| `node testy/prohlizec-novinky.js` | novinky 3.9: dezert, sport, svačina, tučná jídla, před spaním, nemoc, noci |

Všechny kromě prvního potřebují Playwright s prohlížečem Chromium.

`vzor-davky.json` jsou dávky z vydané verze 3.8.1. Nový vzor (`node testy/porovnani.js --vzor`)
ukládej jen tehdy, když se má výpočet schválně změnit.

Repozitář je veřejný: do testů nepatří skutečné dávky, váhy ani jiné zdravotní údaje. Všechna čísla tu jsou vymyšlená.
