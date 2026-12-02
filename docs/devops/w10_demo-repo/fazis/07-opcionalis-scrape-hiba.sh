#!/usr/bin/env bash
# 7. fázis (opcionális): csak a Prometheus mérési útvonalának elrontása.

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

# A target portja 8080-ról 8089-re változik. A segédprogram megvárja,
# hogy a régi target-idősor kivezetődjön (ez legfeljebb kb. 30 másodperc).
python3 lab.py scrape-break

# Az alkalmazás továbbra is 200-at ad, miközben a scrape up értéke 0.
python3 lab.py probe
python3 lab.py query up
python3 lab.py verify --phase scrape-down

# A korábbi minták még az ablakban lehetnek. 35 másodperc után az
# új scrape hiányában a rate nem mért nulla, hanem hiányzó adat lesz.
echo "35 másodperc várakozás a 30 másodperces rate-ablak kifutására..."
sleep 35
python3 lab.py query rate

