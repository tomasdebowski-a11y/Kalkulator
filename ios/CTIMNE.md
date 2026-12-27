# Aplikace pro iPhone

Soukromá aplikace pro rodinu (ne pro App Store: pravidlo Applu 1.4.2 kalkulačky dávek od jednotlivců nepouští).

## Jak je postavená

- **Obrazovky a výpočet jsou ty samé soubory jako na webu** (`../index.html`, `../navod.html`, `../navod/`). Projekt na ně jen odkazuje, nejsou tu kopie. Výpočet se upravuje dál jen ve `vypocet.js` a vkládá přes `node testy/vloz.js`.
- `Kalkulator/most.js` – spojení stránky s telefonem: ukládání, sdílení, PDF, nezhasínání displeje, podklad pro widget. Spouští se před kalkulátorem.
- `Kalkulator/KalkulatorVC.swift` – obrazovka se stránkou, dialogy, sdílení, náhled PDF.
- `Kalkulator/Uloziste.swift` – deník a nastavení v souboru `kalkulator.json` v telefonu + 7 denních kopií. Stránka má data i u sebe; platí kopie s vyšším číslem `verze`.
- `Kalkulator/Soubory.swift` – podává stránce jen povolené soubory z aplikace (adresa `kalkulator://localhost/`; „localhost“ je nutný, jinak by nefungovalo šifrování).
- `Spolecne/` – podklad a vzhled widgetu (používá aplikace i widget).
- `KalkulatorWidget/` – widget na plochu a zamčenou obrazovku. Nic nepočítá, jen ukazuje průběh předpočítaný kalkulátorem.
- `Nastaveni.xcconfig` – **jediné místo** pro označení a název aplikace.
- `projekt.py` – vytváří `Kalkulator.xcodeproj`. Nové soubory ve složkách si Xcode najde sám, skript je potřeba jen při přidání nové části (třeba hodinek). Pozor: přepíše tým vybraný v Xcode.

## Zkoušky

- V počítači bez Macu: `node testy/prohlizec-iphone.js` (spojení s telefonem), ostatní testy viz `testy/CTIMNE.md`.
- V cloudu: `.github/workflows/ios.yml` se spustí po odeslání větve `ios-…`. Sestaví aplikaci pro telefon, ověří 1552 vzorových dávek přímo v prostředí iPhonu a projde aplikaci klepáním na iPhonu 13 Pro a 12 mini.
- V Xcode: Product → Test.

## Pravidla

- Do gitu nepatří žádné zdravotní údaje, hesla ani klíče.
- Po obnovení ze zálohy se v aplikaci vypne sdílení, cloudová záloha a Apple Watch, aby aplikace a web nepřepisovaly stejná data.
- Zkušební aplikace má označení s koncovkou `.zkouska`. Před ostrou verzí se mění v `Nastaveni.xcconfig`.
