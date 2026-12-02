#!/usr/bin/env bash
# 3. fázis: egészséges baseline mérése és bizonyítékainak mentése.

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

# Friss forgalom kell, mert a PromQL-lekérdezések 30 másodperces ablakot
# használnak. A várt rate kb. 5 kérés/s, a hibaarány 0.
python3 lab.py load --seconds 40
python3 lab.py query rate
python3 lab.py query errors

# A p95 másodpercben értendő, és egy időablak eloszlásának becslése;
# nem ugyanaz, mint az alább megjelenített egyedi trace időtartama.
python3 lab.py query p95

# A bizonyítékcsomag lekérdezéseket, runtime konfigurációt, logokat és
# trace-et ment a .lab/evidence/baseline mappába.
python3 lab.py evidence baseline
python3 lab.py logs
python3 lab.py trace

