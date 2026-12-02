#!/usr/bin/env bash

# 3. fázis – kontrollált incidens
#
# A szkript egyetlen változót módosít: a szimulált munkaidő 80 ms-ról
# 350 ms-ra nő.
# Négy munkahellyel a közelítő kapacitás 50/s-ról 11,4/s-ra esik, miközben a
# célforgalom 20/s marad. A terhelési teszt bukása itt elvárt bizonyíték.

set -Eeuo pipefail
source "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/_kozos.sh"
koveteld_munkamappa

fejlec "3. fázis – lassú konfiguráció és terhelés alatti kapacitáshiány"

lab incident

# A k6 küszöbsértés dokumentált kódja 99. Csak ezt fogadjuk el; például az
# 1-es eszközhiba nem jelent sikeresen előidézett incidenst.
vart_kilepes 99 lab load incident

# A PASS itt azt jelenti, hogy a tervezett rossz állapotot sikerült igazolni.
lab verify --phase incident

# Keress capacity_wait_timeout, release, work_ms és wait_ms mezőket. A wait_ms
# mért várakozás, nem azonos a konfigurált 350 ms-os work_ms értékkel.
lab logs

# Az up terhelési szerződés helyett csak a sikeres metrikascrape-et mutatja.
lab query up

# A sor kiürülése után ez ismét adhat 200-at; ettől az incidens nem cáfolódik.
lab probe

printf '\nKövetkező feladat: futtasd a fazis/04-diagnosztikai-bizonyitekok.sh szkriptet.\n'
printf 'A bizonyítékok alapján írj le legalább két hipotézist és azok cáfoló ellenőrzését.\n'
