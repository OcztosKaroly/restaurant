#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
export PATH="$PWD/.tools:$PATH"

pause_for_explanation() {
  if [[ -t 0 ]]; then
    read -r -p "Vizsgáld meg a renderelt manifestet, majd nyomj Entert a folytatáshoz. "
  fi
}

# Ez a fázis az első agentfeladat eredményére épül. Hiányzó workload
# esetén nem egy félrevezető lint-eredménnyel folytatunk.
if [[ ! -f chart/templates/workload.yaml ]]; then
  echo "Hiányzik chart/templates/workload.yaml; előbb oldd meg a PROMPTOK.md első feladatát." >&2
  exit 1
fi

# A szerződésteszt, a két lint és a renderelés más-más szinten
# ellenőrzi a chartot. A renderelt YAML ekkor még nem hoz létre erőforrást.
.venv/bin/python -m unittest discover -s tests -p test_contract.py -v
helm lint chart -f chart/values-staging.yaml
helm lint chart -f chart/values-production-like.yaml
helm template api chart -n helm-lab -f chart/values-staging.yaml > .local/rendered.yaml
cat .local/rendered.yaml
pause_for_explanation

# A szerveroldali dry-run bevonja a Kubernetes API ellenőrzését, de nem
# tartós telepítés. Az utolsó lekérdezés ezt teszi láthatóvá.
bash scripts/k.sh -n helm-lab apply --dry-run=server -f .local/rendered.yaml
bash scripts/k.sh -n helm-lab get deployment
