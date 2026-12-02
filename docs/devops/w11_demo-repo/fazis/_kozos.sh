#!/usr/bin/env bash

# Közös segédfüggvények a 12. heti labor fázisaihoz.
# Ezt a fájlt a számozott szkriptek töltik be; önmagában nem kell futtatni.

set -Eeuo pipefail

FAZIS_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

# A ZIP-ben a fazis könyvtár közvetlenül a 01-start vagy 02-complete alatt van.
# A gyökérben tartott fejlesztői példányt is támogatjuk a helyi ellenőrzéshez.
if [[ -f "${FAZIS_DIR}/../lab.py" ]]; then
  ALAP_LAB_GYOKER="$(cd -- "${FAZIS_DIR}/.." && pwd)"
  PROJEKT_GYOKER="$(cd -- "${ALAP_LAB_GYOKER}/../.." && pwd)"
else
  PROJEKT_GYOKER="$(cd -- "${FAZIS_DIR}/.." && pwd)"
  ALAP_LAB_GYOKER="${PROJEKT_GYOKER}/demo-parts/01-start"
fi

# Alapértelmezetten a fazis könyvtár saját 01-start/02-complete szülőjében
# dolgozunk. Csak eltérő könyvtárszerkezet esetén kell felülírni, például:
# W12_WORKDIR=/masik/hely/01-start ./fazis/00-elokeszites.sh
W12_WORKDIR="${W12_WORKDIR:-${ALAP_LAB_GYOKER}}"

# A hoston nem feltétlenül a "python3" mutat a megfelelő verzióra. A
# W12_PYTHON változóval explicit interpreter adható meg; enélkül előbb a
# python3-at, majd a szokásos verziózott parancsokat próbáljuk ki.
W12_PYTHON="${W12_PYTHON:-}"

python_kivalasztasa() {
  local jelolt

  if [[ -n "${W12_PYTHON}" ]]; then
    if ! command -v "${W12_PYTHON}" >/dev/null 2>&1; then
      printf 'HIBA: a W12_PYTHON interpreter nem található: %s\n' \
        "${W12_PYTHON}" >&2
      return 1
    fi
    if ! "${W12_PYTHON}" -c 'import sys; raise SystemExit(sys.version_info < (3, 10))'; then
      printf 'HIBA: a W12_PYTHON interpreternek Python 3.10+ verziónak kell lennie: %s\n' \
        "${W12_PYTHON}" >&2
      return 1
    fi
    return 0
  fi

  for jelolt in python3 python3.13 python3.12 python3.11 python3.10; do
    if command -v "${jelolt}" >/dev/null 2>&1 && \
      "${jelolt}" -c 'import sys; raise SystemExit(sys.version_info < (3, 10))' \
        >/dev/null 2>&1; then
      W12_PYTHON="${jelolt}"
      return 0
    fi
  done

  printf '%s\n' \
    'HIBA: nem található Python 3.10+ interpreter.' \
    'Telepítsd, vagy add meg például: export W12_PYTHON=python3.10' >&2
  return 1
}

python_futtatasa() {
  python_kivalasztasa
  "${W12_PYTHON}" "$@"
}

fejlec() {
  printf '\n============================================================\n'
  printf '%s\n' "$1"
  printf '============================================================\n\n'
}

koveteld_munkamappa() {
  if [[ ! -f "${W12_WORKDIR}/lab.py" ]]; then
    printf 'HIBA: nem található a labor könyvtára itt: %s\n' "${W12_WORKDIR}" >&2
    printf 'Előbb futtasd a 00-elokeszites.sh fázist.\n' >&2
    exit 1
  fi
}

lab() {
  # A lab.py mindig a munkamásolatból fusson, mert a Compose-projekt az
  # abszolút útvonalhoz kötődik, és a .lab bizonyítékok is ide készülnek.
  (
    cd -- "${W12_WORKDIR}"
    python_futtatasa lab.py "$@"
  )
}

vart_kilepes() {
  # Szándékosan hibás próbáknál csak a dokumentált kilépési kódot fogadjuk
  # el. Így egy eszközhiba nem látszik tévesen sikeres incidenspróbának.
  local vart_kod="$1"
  shift
  local tenyleges_kod

  set +e
  "$@"
  tenyleges_kod=$?
  set -e

  if [[ "${tenyleges_kod}" -ne "${vart_kod}" ]]; then
    printf 'HIBA: várt kilépési kód: %s, tényleges: %s\n' \
      "${vart_kod}" "${tenyleges_kod}" >&2
    return 1
  fi

  printf '\nA várt %s kilépési kód érkezett.\n' "${vart_kod}"
}
