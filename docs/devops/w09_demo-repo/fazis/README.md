# A kész labor fázisszkriptjei

Ezek a szkriptek a teljes gyakorlatot reprodukálható, egymásra épülő
szakaszokra bontják. A labor gyökeréből és közvetlenül ebből a könyvtárból is
elindíthatók; futás előtt automatikusan átváltanak a `02-complete`
munkapéldányba.

A fázisok egymásra épülnek, ezért sorrendben futtasd őket:

```bash
./fazis/00-elokeszites.sh
./fazis/01-kiindulo-allapot.sh
./fazis/02-task-es-check.sh
./fazis/03-elso-alkalmazas-es-idempotencia.sh
./fazis/04-valtozo-es-reload.sh
./fazis/05-hianyzo-notify.sh
./fazis/06-forrasjavitas-es-helyreallitas.sh
./fazis/07-kulso-drift.sh
./fazis/08-hibas-bemenet.sh
./fazis/09-changed-when.sh
# Itt oldható meg a ../PLUSZPONT.md feladat, majd futtatható az ellenőrzése:
./fazis/09a-pluszpont-ellenorzes.sh
./fazis/10-lezaras-es-takaritas.sh
```

A 2. fázishoz szükséges `tasks/configure.yml` ebben a változatban már
rendelkezésre áll. Az előkészítésnél más port is megadható, például:

```bash
./fazis/00-elokeszites.sh 18011
```

Az 503-as válaszok és a szándékosan hibás probe, verify, illetve validate
futtatások a megfelelő fázisban elvárt eredmények. A szkriptek ezeket külön
ellenőrzik: akkor jeleznek hibát, ha egy elvárt hibás parancs váratlanul
sikerül.

A `09a` lépést csak akkor futtasd, ha megoldottad a [pluszpontos
feladatot](../PLUSZPONT.md). A normál gyakorlathoz ez a lépés kihagyható.

