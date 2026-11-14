#!/usr/bin/env bash
set -Eeuo pipefail

# 6. fázis – valódi külső drift és deklaratív helyreállítás.
# A helper csak a saját, címkével azonosított API-konténert távolítja el.
# A forrás, a state és a tartós volume nem törlődik.

PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

python3 scripts/check-phase-state.py drift
python3 lab.py drift-remove-api

# A kliensút hibája most elvárt negatív bizonyíték (tipikusan HTTP 502).
if python3 lab.py request /api/info; then
  echo "HIBA: az API eltávolítása után a kliensút váratlanul sikeres." >&2
  exit 1
else
  echo "Elvárt eredmény: az /api/info jelenleg nem érhető el."
fi

python3 lab.py tofu state list
python3 lab.py tofu plan -out=../.local/drift.tfplan
python3 lab.py tofu show ../.local/drift.tfplan
python3 lab.py tofu show -json ../.local/drift.tfplan | python3 scripts/assert-plan.py --add 1 --change 0 --destroy 0

read -r -p "A terv 1 API-létrehozást mutat. Nyomj Entert a helyreállításhoz, Ctrl-C-t a megszakításhoz. "
python3 lab.py tofu apply ../.local/drift.tfplan
python3 lab.py probe --visits 1

echo "6. fázis kész: az új plan/apply helyreállította az API-t; ez nem folyamatos self-heal."

