#!/usr/bin/env bash

# 4. fázis – diagnosztikai bizonyítékok áttekintése
#
# Ez a fázis nem módosít állapotot. Megmutatja, melyik futás a legutóbbi, és
# hol vannak azok a mentett fájlok, amelyekből tényt és hipotézist kell alkotni.

set -Eeuo pipefail
source "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/_kozos.sh"
koveteld_munkamappa

fejlec "4. fázis – tények, hipotézisek és bizonyítékok"

LATEST="${W12_WORKDIR}/.lab/latest.json"
if [[ ! -f "${LATEST}" ]]; then
  printf 'HIBA: nincs legutóbbi mérési riport: %s\n' "${LATEST}" >&2
  exit 1
fi

printf '%s\n' 'A legutóbbi futás mutatófájlja:'
python_futtatasa -m json.tool "${LATEST}"

printf '\nMentett futási fájlok:\n'
find "${W12_WORKDIR}/.lab/runs" -maxdepth 2 -type f -print | sort

printf '\nVizsgálandó magyarázatok:\n'
printf '%s\n' \
  '  1. Rossz üzleti tartalom okozta a bukást.' \
  '  2. Azonos forgalomnál elégtelen lett a feldolgozási kapacitás.'
printf '%s\n' \
  'A státuszok, a sikeres válaszok tartalma, a 503 reason mező és a' \
  'konfigurációváltozás együtt a második hipotézist támaszthatják alá.'

printf '\nFeladat: a mentett riportokból különítsd el a tényeket, a hipotéziseket és a bizonyítékok korlátait.\n'
printf 'Ha elkészült a diagnózis, futtasd a fazis/05-helyreallitas-es-ujrameres.sh szkriptet.\n'
