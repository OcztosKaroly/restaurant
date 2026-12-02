#!/usr/bin/env bash
# 1. fázis: az alkalmazás és a megfigyelés állapotának szétválasztása.

set -Eeuo pipefail

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
if [[ -f "$SCRIPT_DIR/../lab.py" ]]; then
    DEFAULT_DEMO_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
else
    DEFAULT_DEMO_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/../demo-parts/01-start" && pwd)
fi
DEMO_DIR=$DEFAULT_DEMO_DIR
[[ -f "$DEMO_DIR/lab.py" ]] || {
    echo "HIBA: előbb futtasd a 00-elokeszites.sh fázist." >&2
    exit 1
}
cd -- "$DEMO_DIR"

# Az üzleti próba HTTP 200-at ad: az API és a katalógus működik.
python3 lab.py probe

# A 01-start esetén az API job idősora még hiányzik. Az üres lista nem
# nulla forgalmat jelent, hanem hiányzó mérést. A 02-complete esetén itt 1
# látható, mert abban a referencia-konfiguráció már kész.
python3 lab.py query up

# Az alkalmazás /metrics végpontján már látszik a counter és a
# histogram; a hiány a Prometheus gyűjtési konfigurációjában van.
python3 lab.py metrics
if ! grep -Fq 'api:8080' observability/prometheus.yml; then
    python3 lab.py verify --phase start
else
    echo "A 02-complete mappában a hiányos start ellenőrzés nem alkalmazható."
fi

