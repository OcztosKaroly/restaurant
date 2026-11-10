#!/usr/bin/env bash
set -Eeuo pipefail

# 3. fázis – az első mentett terv alkalmazása és háromféle bizonyíték.
# A tervet ismét megmutatjuk, mert mentett terv apply-ja nem kér igenlést.

PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

PLAN_FILE=.local/initial.tfplan
[[ -f "$PLAN_FILE" ]] || { echo "HIBA: hiányzik a $PLAN_FILE; futtasd a 02 fázist." >&2; exit 1; }

python3 scripts/check-phase-state.py initial
python3 lab.py tofu show ../.local/initial.tfplan
python3 lab.py tofu show -json ../.local/initial.tfplan | python3 scripts/assert-plan.py --add 6 --change 0 --destroy 0
read -r -p "A terv megfelelő. Alkalmazható? Nyomj Entert a folytatáshoz, Ctrl-C-t a megszakításhoz. "
python3 lab.py tofu apply ../.local/initial.tfplan

# State-, Docker- és HTTP-nézőpont.
python3 lab.py tofu state list
python3 lab.py inspect
python3 lab.py probe --visits 0

# A detailed-exitcode jelentése: 0=nincs eltérés, 1=hiba, 2=van eltérés.
set +e
python3 lab.py tofu plan -detailed-exitcode
plan_status=$?
set -e
if (( plan_status != 0 )); then
  echo "HIBA: az első apply után eltérésmentes (0 kódú) tervet vártunk, kapott kód: $plan_status" >&2
  exit "$plan_status"
fi

echo "3. fázis kész: működő HTTP, visits=0, eltérésmentes terv."

