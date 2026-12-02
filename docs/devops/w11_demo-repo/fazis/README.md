# A labor reprodukálásának fázisai

Ezekkel a szkriptekkel otthon, lépésről lépésre reprodukálhatod a
terhelési mérést, az incidenst, a diagnózist, a helyreállítást és a kiadási
kapu ellenőrzését. A szkriptek mindig annak a labormappának a `lab.py`
fájlját használják, amelyben találhatók; nem készítenek ideiglenes
munkamásolatot.

A `00-elokeszites.sh` csak a helyi előfeltételeket ellenőrzi, majd közvetlenül az aktuális labormappát indítja el. Nem futtat olyan teljes auditot, amely ideiglenes munkamásolatot készítene.

## Futtatási sorrend

Lépj be a használni kívánt állapotba, majd onnan futtasd:

```bash
cd demo-parts/01-start       # vagy: cd demo-parts/02-complete
./fazis/00-elokeszites.sh
./fazis/01-kiindulasi-allapot.sh
```

Ezután egészítsd ki a `load.js` fájlt a `FELADAT.md` szerint, majd folytasd
a fázisokat ebben a sorrendben:

```bash
./fazis/02-meresi-szerzodes-es-baseline.sh
./fazis/03-kontrollalt-incidens.sh
./fazis/04-diagnosztikai-bizonyitekok.sh
./fazis/05-helyreallitas-es-ujrameres.sh
./fazis/06-postmortem-es-kiadasi-kapu.sh
./fazis/07-lezaras.sh
```

A 4. fázisban a saját mérési bizonyítékaidból készíts diagnózist.
Az 5. fázis után töltsd ki a `RUNBOOK.md`, a 6. fázis után pedig a
`POSTMORTEM.md` fájlt. Ne adj meg kitalált értéket vagy időpontot: mindig az
aktuális `.lab` könyvtárban lévő saját futási adatokat használd.

## Eltérő könyvtárszerkezet vagy portok

Normál kicsomagolásnál nem kell könyvtárváltozót beállítani. Ha mégis másik labormappát szeretnél vezérelni, minden fázist ugyanazzal a `W12_WORKDIR` értékkel futtass:

```bash
export W12_WORKDIR=/oktatas/week12/01-start
./fazis/00-elokeszites.sh
./fazis/01-kiindulasi-allapot.sh
```

Portütközésnél az első fázis előtt állítsd be, és ugyanabban a shellben tartsd meg:

```bash
export W12_API_PORT=18122
export W12_PROM_PORT=19122
export W12_GRAFANA_PORT=13122
```

Ha a rendszer alapértelmezett `python3` parancsa 3.10-nél régebbi, de van
verziózott Pythonod, a fázisszkriptek automatikusan megpróbálják azt
használni. Az interpreter explicit is megadható:

```bash
export W12_PYTHON=python3.10
./fazis/00-elokeszites.sh
```

A rendszer globális `python3` symlinkjét emiatt nem kell átállítani.

## Szándékosan nem nulla eredmények

- A kezdő `profile-check` elvárt kódja `1`.
- Az incidensterhelés k6 küszöbsértésének elvárt kódja `99`.
- A lassú jelölt gate általi elutasításának elvárt kódja `3`.
- A recover utáni, de újramérés előtti stale riport elutasításának elvárt kódja `1`.

A szkriptek ezeket egyenként ellenőrzik. Más kilépési kód esetén
megállnak, ezért egy Docker-, konfigurációs vagy eszközhiba nem minősül
tévesen sikeres próbának.

## Újrakezdés

A fázisok közvetlenül a kicsomagolt labormappa fájljait és annak
`.lab` könyvtárát használják. Teljesen tiszta újrakezdéshez csomagold ki
újra a ZIP-et egy üres könyvtárba. A szkriptek nem törlik és nem írják
felül automatikusan a korábbi bizonyítékokat.
