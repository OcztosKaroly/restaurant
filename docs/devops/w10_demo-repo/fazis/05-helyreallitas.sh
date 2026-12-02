#!/usr/bin/env bash
# 5. fázis: a bizonyított ok minimális javítása és ellenőrzése.

set -Eeuo pipefail

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
if [[ -f "$SCRIPT_DIR/../lab.py" ]]; then
    DEFAULT_DEMO_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
else
    DEFAULT_DEMO_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/../demo-parts/01-start" && pwd)
fi
DEMO_DIR=$DEFAULT_DEMO_DIR
[[ -f "$DEMO_DIR/lab.py" ]] || { echo "HIBA: hiányzik a demó munkamásolata." >&2; exit 1; }
cd -- "$DEMO_DIR"

# Csak a runtime timeout áll vissza 200 ms-ra, a release v3-fixed lesz; a
# katalógus 80 ms-os munkáját és a megfigyelést nem manipuláljuk.
python3 lab.py recover

# A teljes 40 másodperces friss ablak bizonyítja, hogy a korábbi hibák
# kifutottak: HTTP 200, up=1, nulla hibaarány, inactive riasztás várható.
python3 lab.py load --seconds 40
python3 lab.py verify --phase ready
python3 lab.py evidence recovery

