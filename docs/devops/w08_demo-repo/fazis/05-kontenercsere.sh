#!/usr/bin/env bash
set -Eeuo pipefail

# 5. fázis – valódi API-konténercsere, külön életciklusú adattal.
# Az APP_MESSAGE változása replacementet okoz. A külön Docker volume
# nincs a törlési tervben, ezért a számlálónak meg kell maradnia.

PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

python3 scripts/check-phase-state.py message
old_api_id="$(python3 lab.py tofu output -raw api_id)"
echo "Csere előtti API ID: $old_api_id"

python3 lab.py set --message 'IaC v2'
python3 lab.py tofu plan -out=../.local/message.tfplan
python3 lab.py tofu show ../.local/message.tfplan
python3 lab.py tofu show -json ../.local/message.tfplan | python3 scripts/assert-plan.py --add 1 --change 0 --destroy 1

read -r -p "A terv 1 add, 0 change, 1 destroy. Nyomj Entert az apply-hoz, Ctrl-C-t a megszakításhoz. "
python3 lab.py tofu apply ../.local/message.tfplan
python3 lab.py probe --visits 1

new_api_id="$(python3 lab.py tofu output -raw api_id)"
echo "Csere utáni API ID: $new_api_id"
if [[ "$old_api_id" == "$new_api_id" ]]; then
  echo "HIBA: az API ID nem változott, pedig valódi cserét vártunk." >&2
  exit 1
fi

set +e
python3 lab.py tofu plan -detailed-exitcode
plan_status=$?
set -e
(( plan_status == 0 )) || { echo "HIBA: apply után 0 kódú tervet vártunk, kapott kód: $plan_status" >&2; exit "$plan_status"; }

echo "5. fázis kész: az API kicserélődött, a visits=1 adat megmaradt."

