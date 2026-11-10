#!/usr/bin/env bash
set -Eeuo pipefail

# 8. fázis – HCL-cím átnevezése és moved blokk.
# A forrásszerkesztés szándékosan nem automatizált: előbb látni kell a
# moved nélküli hibás csere-tervet, majd ugyanazt a konténert kell az új HCL-
# címhez rendelni. A rename-only tervet SOHA nem alkalmazzuk.

PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

python3 scripts/check-phase-state.py rename
old_api_id="$(python3 lab.py tofu output -raw api_id)"
echo "Átnevezés előtti API ID: $old_api_id"

cat <<'EOF'

Első szerkesztési lépés:
1. Az infra/main.tf fájlban nevezd át a docker_container.api címet
   docker_container.service címre.
2. Frissítsd a rá mutató hivatkozásokat az infra/main.tf és
   infra/outputs.tf fájlokban.
3. A Docker-nevet és a bemeneteket ne változtasd meg.
4. Moved blokkot még ne hozz létre.
EOF
read -r -p "A szerkesztés után nyomj Entert a moved nélküli tervhez. "

python3 lab.py tofu plan -out=../.local/rename-only.tfplan
python3 lab.py tofu show ../.local/rename-only.tfplan
python3 lab.py tofu show -json ../.local/rename-only.tfplan | python3 scripts/assert-plan.py --add 1 --change 0 --destroy 1

cat <<'EOF'

Megállási pont: a terv a régi címen törlést, az új címen
létrehozást mutat. Ezt a tervet nem alkalmazzuk.

Most hozd létre az infra/moved.tf fájlt ezzel a tartalommal:

moved {
  from = docker_container.api
  to   = docker_container.service
}
EOF
read -r -p "A moved blokk mentése után nyomj Entert az új tervhez. "

if [[ ! -f infra/moved.tf ]] || ! grep -q 'from *= *docker_container.api' infra/moved.tf || ! grep -q 'to *= *docker_container.service' infra/moved.tf; then
  echo "HIBA: az infra/moved.tf nem tartalmazza a várt api -> service összerendelést." >&2
  exit 1
fi

python3 lab.py tofu fmt -check
python3 lab.py tofu plan -out=../.local/rename-mapped.tfplan
python3 lab.py tofu show ../.local/rename-mapped.tfplan
python3 lab.py tofu show -json ../.local/rename-mapped.tfplan | python3 scripts/assert-plan.py --add 0 --change 0 --destroy 0

read -r -p "A terv 0 add, 0 change, 0 destroy és címáthelyezést mutat. Nyomj Entert az apply-hoz. "
python3 lab.py tofu apply ../.local/rename-mapped.tfplan
python3 lab.py tofu state list
new_api_id="$(python3 lab.py tofu output -raw api_id)"
echo "Átnevezés utáni API ID: $new_api_id"
python3 lab.py probe --visits 1

if [[ "$old_api_id" != "$new_api_id" ]]; then
  echo "HIBA: a moved művelet mellett a konténer ID-jának meg kellett volna maradnia." >&2
  exit 1
fi

echo "8. fázis kész: ugyanaz a konténer az új docker_container.service state-címen szerepel."

