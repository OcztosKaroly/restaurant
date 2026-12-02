#!/usr/bin/env bash

# 1. fázis – működő kiindulási állapot
#
# Ellenőrizd az API helyes válaszát és az up metrikát, majd vizsgáld meg,
# hogy a kezdő load.js tartalmazza-e már a teljes terhelési szerződést.

set -Eeuo pipefail
source "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/_kozos.sh"
koveteld_munkamappa

fejlec "1. fázis – működő API, de még hiányos terhelési szerződés"

# Elvárt üzleti válasz: quote_id=42, amount_cents=4200, currency=EUR; release v1.
lab probe
lab verify --phase start

# Az up=1 csak azt jelenti, hogy a Prometheus le tudja kérni a metrikavégpontot.
lab query up

# A 01-start load.js még 1 VU / 5 s smoke profil, ezért az 1-es kód a várt
# eredmény. Ha korábban már elkészítetted a profilt, a várt kód 0.
# Más kód eszköz- vagy konfigurációs hibát jelent.
set +e
lab profile-check
PROFILE_KOD=$?
set -e

case "${PROFILE_KOD}" in
  0)
    printf '\nA teljes mérési szerződés már jelen van.\n'
    ;;
  1)
    printf '\nA hiányos kezdő profil tervezetten elutasítva.\n'
    ;;
  *)
    printf 'HIBA: váratlan profile-check kilépési kód: %s\n' "${PROFILE_KOD}" >&2
    exit 1
    ;;
esac

printf '\nKövetkező feladat: egészítsd ki a load.js options részét a FELADAT.md szerint.\n'
printf 'Ezután futtasd a fazis/02-meresi-szerzodes-es-baseline.sh szkriptet.\n'
