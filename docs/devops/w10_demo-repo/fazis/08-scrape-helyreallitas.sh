#!/usr/bin/env bash
# 8. fázis (opcionális): a scrape-port javítása és újrabizonyítása.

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

# A helper kizárólag az előző fázisban létrehozott 8089-es targetet
# javítja vissza 8080-ra; normál állapotban szándékosan hibával leállna.
python3 lab.py scrape-fix
python3 lab.py load --seconds 40
python3 lab.py verify --phase ready

