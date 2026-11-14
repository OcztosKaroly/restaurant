#!/usr/bin/env bash
set -Eeuo pipefail

# 1. fázis – a célpont és a kiinduló állapot megfigyelése.
# A folyamatnak már elérhetőnek kell lennie (/ready = 200), miközben a
# szolgáltatás konfigurációja még hiányzik (/api/info = 503). A 503 itt
# elvárt állapot, ezért kontrolláltan vizsgáljuk a hibás visszatérési kódot.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
LAB_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
cd "$LAB_ROOT"

expect_failure() {
  local description="$1"
  shift
  echo "== Elvárt hiba: $description =="
  if "$@"; then
    echo "HIBA: a parancs váratlanul sikerült: $description" >&2
    return 1
  fi
  echo "Az elvárt hibás állapotot megfigyeltük."
}

echo "== Ansible inventory =="
python3 lab.py inventory

echo "== A folyamat readiness végpontja =="
python3 lab.py request /ready

expect_failure "konfiguráció nélkül az /api/info HTTP 503" \
  python3 lab.py request /api/info

echo "== Kívánt, lemezen lévő és aktív állapot =="
python3 lab.py inspect

