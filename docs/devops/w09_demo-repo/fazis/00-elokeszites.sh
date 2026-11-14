#!/usr/bin/env bash
set -Eeuo pipefail

# 0. fázis – óra előtti előkészítés.
# A ZIP kicsomagolása itt már nem szükséges: ez a szkript a kicsomagolt
# demo-parts projekt része. Lefuttatja a teszteket, majd létrehozza a labor
# saját konténerét és runtime volume-ját. Az image első buildje internetet
# igényelhet.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
LAB_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
cd "$LAB_ROOT"

PORT="${1:-18010}"
if [[ $# -gt 1 || ! "$PORT" =~ ^[0-9]+$ ]]; then
  echo "Használat: $0 [port]" >&2
  exit 2
fi

echo "== Egységtesztek =="
python3 -m unittest discover -s tests -v

echo "== Labor előkészítése a 127.0.0.1:${PORT} címen =="
python3 lab.py prepare --port "$PORT"

echo "Az előkészítés kész. Az Ansible még nem írt szolgáltatáskonfigurációt."

