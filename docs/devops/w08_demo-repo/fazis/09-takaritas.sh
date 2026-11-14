#!/usr/bin/env bash
set -Eeuo pipefail

# 9. fázis – lezárás és célzott takarítás.
# A destroy terv a számlálót tartalmazó volume-ot is törli. Nem futtatunk
# globális Docker-takarítást, és nem töröljük kézzel a state-et.

PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

python3 lab.py tofu plan -destroy -out=../.local/destroy.tfplan
python3 lab.py tofu show ../.local/destroy.tfplan
python3 lab.py tofu show -json ../.local/destroy.tfplan | python3 scripts/assert-plan.py --add 0 --change 0 --destroy 6

cat <<'EOF'

Ellenőrizd, hogy csak a saját laborprefix erőforrásai szerepelnek a tervben.
A folytatás visszafordíthatatlanul törli a Docker volume-ot és a visits adatot.
EOF
read -r -p "A törlési terv megfelelő. Gépeld be pontosan: TORLES: " confirmation
if [[ "$confirmation" != "TORLES" ]]; then
  echo "A takarítás megszakadt; a terv nem lett alkalmazva."
  exit 1
fi

python3 lab.py tofu apply ../.local/destroy.tfplan

state_after="$(python3 lab.py tofu state list)"
if [[ -n "$state_after" ]]; then
  echo "HIBA: az apply után az állapotlista nem üres:" >&2
  printf '%s\n' "$state_after" >&2
  exit 1
fi

# Csak a sikeres destroy és az üres state után állítjuk vissza azokat a
# verziózott forrásokat, amelyeket a 04–08. fázis szándékosan módosított.
python3 scripts/reset-demo-source.py
python3 scripts/check-phase-state.py initial

echo "9. fázis kész: az infrastruktúra és a volume törölve, a state üres, a tanítási forrás ismét a kezdő állapotban van."
