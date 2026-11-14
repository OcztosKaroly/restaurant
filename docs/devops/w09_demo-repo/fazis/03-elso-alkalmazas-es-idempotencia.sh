#!/usr/bin/env bash
set -Eeuo pipefail

# 3. fázis – első alkalmazás és idempotencia.
# Az első futás telepíti a sablont és értesíti a reload handlert. A verify és
# a hostoldali probe a ténylegesen aktív v1 értéket is ellenőrzi. A második
# azonos futásnak changed=0 eredményt kell adnia, új reload nélkül.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
LAB_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
cd "$LAB_ROOT"

echo "== Első normál alkalmazás =="
python3 lab.py ansible site.yml
python3 lab.py ansible verify.yml
python3 lab.py probe
python3 lab.py inspect

echo "== Második, változatlan alkalmazás: idempotencia =="
python3 lab.py ansible site.yml
python3 lab.py ansible verify.yml
python3 lab.py probe

echo "A recap mellett az aktív tartalom és a reloadszámláló is bizonyíték."

