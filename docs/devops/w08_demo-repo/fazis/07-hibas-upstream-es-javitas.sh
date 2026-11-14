#!/usr/bin/env bash
set -Eeuo pipefail

# 7. fázis – sikeres apply és üres plan mellett hibás szolgáltatás.
# Előbb szándékosan 8081-re állítjuk az upstream portot. A gateway saját
# /ready végpontja ettől még egészséges, de a teljes kliensút hibás lesz.

PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

python3 scripts/check-phase-state.py route
python3 lab.py set --upstream-port 8081
python3 lab.py tofu plan -out=../.local/bad-route.tfplan
python3 lab.py tofu show ../.local/bad-route.tfplan
python3 lab.py tofu show -json ../.local/bad-route.tfplan | python3 scripts/assert-plan.py --add 1 --change 0 --destroy 1
read -r -p "Ez szándékos hibainjektálás. Nyomj Entert az apply-hoz, Ctrl-C-t a megszakításhoz. "
python3 lab.py tofu apply ../.local/bad-route.tfplan

python3 lab.py request /ready
if python3 lab.py request /api/info; then
  echo "HIBA: a hibás upstream mellett az /api/info váratlanul sikeres." >&2
  exit 1
else
  echo "Elvárt eredmény: /ready=200, miközben /api/info hibás (tipikusan 502)."
fi

# Az IaC eltérésmentes: pontosan a hibásan deklarált port valósult meg.
set +e
python3 lab.py tofu plan -detailed-exitcode
plan_status=$?
set -e
(( plan_status == 0 )) || { echo "HIBA: itt eltérésmentes tervet vártunk, kapott kód: $plan_status" >&2; exit "$plan_status"; }

# Olvasó diagnózis: gateway health, kliensút, belső API-health,
# tényleges proxykonfiguráció és a gateway naplója.
python3 lab.py diagnose

read -r -p "A bizonyítékok áttekintése után nyomj Entert a minimális javításhoz. "
python3 lab.py set --upstream-port 8080
python3 lab.py tofu plan -out=../.local/fixed-route.tfplan
python3 lab.py tofu show ../.local/fixed-route.tfplan
python3 lab.py tofu show -json ../.local/fixed-route.tfplan | python3 scripts/assert-plan.py --add 1 --change 0 --destroy 1
read -r -p "A javítási terv megfelelő. Nyomj Entert az apply-hoz, Ctrl-C-t a megszakításhoz. "
python3 lab.py tofu apply ../.local/fixed-route.tfplan
python3 lab.py probe --visits 1

set +e
python3 lab.py tofu plan -detailed-exitcode
plan_status=$?
set -e
(( plan_status == 0 )) || { echo "HIBA: javítás után 0 kódú tervet vártunk, kapott kód: $plan_status" >&2; exit "$plan_status"; }

echo "7. fázis kész: a deklarált port javítása után a teljes kliensút ismét működik."

