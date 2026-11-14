#!/usr/bin/env bash
set -Eeuo pipefail

# 4. fázis – tartós adat létrehozása és helyben történő módosítás.
# A POST pontosan egyszer növeli a számlálót. Ezután csak az intent owner
# mezője változik; Docker-konténernek nem kell cserélődnie.

PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

python3 scripts/check-phase-state.py owner
python3 lab.py request /api/visits --post
python3 lab.py request /api/visits

python3 lab.py set --owner csapat09
python3 lab.py tofu plan -out=../.local/owner.tfplan
python3 lab.py tofu show ../.local/owner.tfplan
python3 lab.py tofu show -json ../.local/owner.tfplan | python3 scripts/assert-plan.py --add 0 --change 1 --destroy 0

read -r -p "A terv 0 add, 1 change, 0 destroy. Nyomj Entert az apply-hoz, Ctrl-C-t a megszakításhoz. "
python3 lab.py tofu apply ../.local/owner.tfplan
python3 lab.py probe --visits 1

echo "4. fázis kész: az intent helyben frissült, a konténer és a visits=1 adat megmaradt."

