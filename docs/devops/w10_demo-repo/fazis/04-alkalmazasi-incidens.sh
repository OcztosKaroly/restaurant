#!/usr/bin/env bash
# 4. fázis: timeoutos alkalmazási incidens előállítása.
# A verify itt akkor PASS, ha a szándékosan hibás állapot helyesen látszik.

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

# Az API timeoutja 200 ms-ról 40 ms-ra csökken, miközben a katalógus
# munkája kb. 80 ms marad. A Prometheus scrape ettől még sikeres (up=1).
python3 lab.py incident
python3 lab.py load --seconds 40
python3 lab.py verify --phase incident

# Az incidens bizonyítékait külön mentjük, hogy összevethetők legyenek
# a baseline runtime-, log- és trace-adataival.
python3 lab.py evidence incident

