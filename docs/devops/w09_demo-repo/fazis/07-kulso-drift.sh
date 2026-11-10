#!/usr/bin/env bash
set -Eeuo pipefail

# 7. fázis – külső drift felismerése és javítása.
# Egy külső művelet csak a runtime-fájlt írja át. A kívánt forrás és az aktív
# folyamat v3 marad; a check/diff a lemez eltérését mutatja. A normál apply
# visszaállítja a kívánt fájlt, a handler pedig reloadol.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
LAB_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
cd "$LAB_ROOT"

echo "== Külső lemezeltérés létrehozása =="
python3 lab.py drift --message 'Kezi elteres'
python3 lab.py inspect
python3 lab.py ansible site.yml --check --diff

echo "== Az aktív folyamat a reload előtt továbbra is v3 =="
python3 lab.py request /api/info

echo "== A kijelölt kívánt állapot visszaállítása =="
python3 lab.py ansible site.yml
python3 lab.py ansible verify.yml
python3 lab.py probe

