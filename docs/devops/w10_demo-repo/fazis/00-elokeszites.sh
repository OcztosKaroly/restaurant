#!/usr/bin/env bash
# 0. fázis: a ZIP-ben levő demó ellenőrzése és helyi indítása.

set -Eeuo pipefail

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
if [[ -f "$SCRIPT_DIR/../lab.py" ]]; then
    DEMO_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
else
    DEMO_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/../demo-parts/01-start" && pwd)
fi

command -v python3 >/dev/null || { echo "HIBA: a python3 nem található." >&2; exit 1; }
command -v docker >/dev/null || { echo "HIBA: a docker nem található." >&2; exit 1; }
docker compose version >/dev/null

if [[ ! -f "$DEMO_DIR/lab.py" ]]; then
    echo "HIBA: a ZIP-en belüli demómappa nem található: $DEMO_DIR" >&2
    exit 1
fi

cd -- "$DEMO_DIR"
echo "Helyben használt demómappa: $DEMO_DIR"
pwd

# Az up buildel, lefuttatja az alkalmazástesztek buildlépését, elindítja
# az öt szolgáltatást, majd megvárja a szükséges végpontokat.
python3 lab.py up

# A start fázisban az API-target még hiányzik. A complete referencia ezt
# már tartalmazza; ott egy üzleti próba igazolja a sikeres helyi indulást.
if grep -Fq 'api:8080' observability/prometheus.yml; then
    echo "Kész megfigyelési konfiguráció felismerve (02-complete)."
    python3 lab.py probe
else
    echo "Kezdő megfigyelési konfiguráció felismerve (01-start)."
    python3 lab.py verify --phase start
fi
python3 lab.py urls

