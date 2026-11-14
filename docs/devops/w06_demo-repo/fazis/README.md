# A gyakorlat fázisai

Ezek a shell szkriptek az `OKTATOI-FORGATOKONYV.md` parancsait tartalmazzák az eredeti sorrendben, magyarázó kommentekkel. Nem rejtenek el további automatizmust: a parancsok kimenetét ugyanúgy el kell olvasni és értelmezni, mint amikor egyenként futtatjuk őket.

Minden fájlt a munkapéldány gyökeréből, ugyanabban a terminálban, `source` paranccsal futtass:

```bash
source fazis/00-elokeszites.sh
source fazis/03-telepites-alapallapot.sh
source fazis/04a-service-porthiba.sh
```

A `source` azért fontos, mert a forgatókönyv egyes fázisai változókat adnak át a következőnek: például az `api_pod`, az `api_ip` és a `good_revision` értékét.

A `01. Az alkalmazás szerződése` és a `02. A hiányzó manifest létrehozása` oktatói beszélgetés, illetve agentfeladat; ezekhez a forgatókönyv nem ad futtatandó shell-parancsblokkot. A fázisszkriptek ezért 00 után 03-mal folytatódnak.

## Sorrend

1. `00-elokeszites.sh`
2. `03-telepites-alapallapot.sh`
3. `04a-service-porthiba.sh`
4. A hiba közös diagnózisa után: `04b-service-portjavitas.sh`
5. `05a-readiness-hiba.sh`, majd `05b-readiness-helyreallitas.sh`
6. `06a-skalazas.sh`, majd `06b-pod-potlas.sh`
7. `07-hibas-kiadas.sh`, majd `08-visszaallitas.sh`
8. `09-forras-egyeztetes.sh`
9. Opcionálisan: `10-configmap-pillanatkep.sh`
10. Opcionálisan: `11a-secret-es-jogosultsag.sh`
11. Szükség esetén: `12-gyors-helyreallitas.sh`
12. Az óra végén: `13-takaritas.sh`

A port-forward kiegészítést két terminálban kell futtatni. A második terminálban add ki a `11b-port-forward.sh`, az elsőben pedig a `11c-port-forward-proba.sh` parancsait. A port-forwardot Ctrl+C zárja le.
