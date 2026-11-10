#!/usr/bin/env bash
set -Eeuo pipefail

# 0. fázis – óra előtti előkészítés.
# Helyben telepíti az OpenTofu eszközt, ellenőrzi a kész alkalmazást és
# előkészíti a labort. Infrastruktúrát még nem alkalmaz.

PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

python3 scripts/install-tools.py
python3 -m unittest discover -s tests -v

# Ha az alapértelmezett 18090 port foglalt, egy friss munkapéldány első
# előkészítésekor ezt futtasd helyette: python3 lab.py prepare --port 18091
python3 lab.py prepare

echo "0. fázis kész: az eszközök és a labor elő vannak készítve; apply nem futott."

