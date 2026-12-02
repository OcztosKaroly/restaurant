#!/usr/bin/env bash
# 6. fázis: a helyreállított állapot SLI/SLO-szempontú értelmezése.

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

# Ugyanazon eseményhalmaz három nézete: felhasználói eredmény,
# mérési elérhetőség és jogosult kérések hibaaránya.
python3 lab.py probe
python3 lab.py query up
python3 lab.py query errors

cat <<'EOF'

Megbeszélendő:
- A sikerességi SLI csak a jogosult GET /orders/{id} kéréseket méri.
- A health és metrics kérések bevonása elfedhetné a felhasználói hibát.
- Az up=1 csak a scrape sikerét bizonyítja, az üzleti sikert nem.
- A 20%-os, 6 másodperces szabály demóriasztás, nem production SLO.
- Ebből a rövid mesterséges futásból nem igazolható 30 napos SLO.
EOF

