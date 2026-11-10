# Gyakorlati fázisok

A szkriptek a gyakorlat lépéseit 0–9. fázisra bontják. Mindegyik
szkript a saját helyéből meghatározza a projekt gyökerét, ezért bármely
munkakönyvtárból elindítható. A fázisokat sorrendben futtasd:

```bash
./fazis/00-elokeszites.sh
./fazis/01-kovetelmenyek.sh
./fazis/02-deklaracio-ellenorzese.sh
./fazis/03-elso-alkalmazas.sh
./fazis/04-helyben-modositas.sh
./fazis/05-kontenercsere.sh
./fazis/06-kulso-drift.sh
./fazis/07-hibas-upstream-es-javitas.sh
./fazis/08-cimatnevezes-moved.sh
./fazis/09-takaritas.sh
```

A `02` fázis előtt az `infra/main.tf`-nek el kell készülnie a `FELADAT.md`
szerint. A mentett tervek alkalmazása előtt a szkriptek megállnak, mert az
`apply` nem kér saját interaktív jóváhagyást. A `08` fázis két forráskód-
módosításnál is megáll; ezek a feladat elvégzendő részei.

A szkriptek minden apply előtt gépileg ellenőrzik a mentett terv műveletszámait.
A `09` fázis a sikeres destroy és az üres state ellenőrzése után visszaállítja
az ismert gyakorlati kezdőértékeket, a `docker_container.api` HCL-címet, és
eltávolítja a gyakorlat `moved.tf` fájlját. Ezután ugyanebben a
munkapéldányban ismét elindítható a sorozat a `02` fázistól.

A szkriptek kizárólag a `lab.py` wrapperen keresztül kezelik az OpenTofu
infrastruktúrát. Nem törlik és nem szerkesztik kézzel a `.local` tartalmát.

