#!/usr/bin/env bash

# 2. fázis – mérési szerződés és baseline
#
# Ezt azután futtasd, hogy a FELADAT.md szerint kiegészítetted a load.js
# options részét. A szkript ellenőrzi a profilt, baseline mérést indít, majd
# ellenőrzi, hogy a friss eredmény teljesíti-e a szerződést.

set -Eeuo pipefail
source "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/_kozos.sh"
koveteld_munkamappa

fejlec "2. fázis – 20 iteráció/s szerződés és baseline"

# Elvárt profil: constant-arrival-rate, 20/s, 30 s, 20–40 VU; üzleti siker
# >99%, p95 <250 ms, dropped_iterations=0.
if ! lab profile-check; then
  printf '\nA profil még nem kész. Egészítsd ki a %s/load.js fájlt a FELADAT.md szerint.\n' \
    "${W12_WORKDIR}" >&2
  exit 1
fi

# A baseline nagyjából 600 kérést indít. A pontos érték környezetfüggő.
lab load baseline

# Csak friss, az aktuális konfigurációval és script-hash-sel készült mérés jó.
lab verify --phase ready

printf '\nBizonyítékok: %s/.lab/latest.json és %s/.lab/runs/\n' \
  "${W12_WORKDIR}" "${W12_WORKDIR}"
printf 'Jegyezd fel a futás azonosítóját, a kérésszámot, a sikerarányt és a p95 késleltetést.\n'
printf 'Következő lépés: futtasd a fazis/03-kontrollalt-incidens.sh szkriptet.\n'
