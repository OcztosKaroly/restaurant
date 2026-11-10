#!/usr/bin/env bash
set -Eeuo pipefail

# 2. fázis – a FELADAT.md alapján elkészült infra/main.tf ellenőrzése.
# A fázis formázást, validálást és mentett tervet készít, de nem
# alkalmazza azt. Az elvárt terv: 6 létrehozás, 0 módosítás, 0 törlés.

PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

if [[ ! -f infra/main.tf ]]; then
  echo "HIBA: előbb készítsd el az infra/main.tf fájlt a FELADAT.md szerint." >&2
  exit 1
fi

python3 scripts/check-phase-state.py initial
python3 lab.py tofu fmt -check
python3 lab.py tofu validate
python3 lab.py tofu plan -out=../.local/initial.tfplan
python3 lab.py tofu show ../.local/initial.tfplan
python3 lab.py tofu show -json ../.local/initial.tfplan | python3 scripts/assert-plan.py --add 6 --change 0 --destroy 0

cat <<'EOF'

Megállási pont: ellenőrizd, hogy a terv 6 létrehozást mutat:
két hálózatot, egy kötetet, két konténert és a terraform_data.intent
objektumot. Ebben a fázisban apply nem futott.
EOF

