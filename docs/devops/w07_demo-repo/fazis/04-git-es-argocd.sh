#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
export PATH="$PWD/.tools:$PATH"
wait_timeout="${FAZIS_WAIT_TIMEOUT:-90s}"

pause_for_explanation() {
  if [[ -t 0 ]]; then
    read -r -p "Figyeld meg az OutOfSync/Missing állapotot, majd nyomj Entert a kézi synchez. "
  fi
}

# Ez a fázis a második agentfeladat eredményére épül. Most már a teljes
# tesztsornak sikerülnie kell.
if [[ ! -f argocd/applications.yaml ]]; then
  echo "Hiányzik argocd/applications.yaml; előbb oldd meg a PROMPTOK.md második feladatát." >&2
  exit 1
fi
.venv/bin/python -m unittest discover -s tests -v
git status --short
git diff -- chart argocd

# Start munkapéldányban publikáljuk az agent változtatásait. Complete
# munkapéldányban a megoldás már az első commit része, ezért nincs üres commit.
if [[ -n "$(git status --porcelain -- chart argocd/applications.yaml)" ]]; then
  .venv/bin/python lab.py publish "Complete chart and Applications"
else
  echo "Nincs publikálandó chart/Application változás; a kész baseline-t használjuk."
fi

# Az Applicationök látják a Gitben rögzített szándékot, de a kezdeti
# kézi policy miatt a workload még nem jön létre.
bash scripts/k.sh apply -f argocd/applications.yaml
# Az Application-controller aszinkron. A kiírás előtt megvárjuk azt az
# állapotot, amelyet ebben a tanítási pontban valóban meg akarunk figyelni.
bash scripts/k.sh -n argocd wait application/api-staging \
  "--for=jsonpath={.status.sync.status}=OutOfSync" --timeout="$wait_timeout"
bash scripts/k.sh -n argocd get applications
bash scripts/k.sh -n staging get deployment
pause_for_explanation

# A sync műveletet kér; a wait a konkrét commit feldolgozását és a Healthy
# állapotot, a probe pedig a Service-en át kapott alkalmazásválaszt bizonyítja.
.venv/bin/python lab.py sync staging
.venv/bin/python lab.py wait staging "$(git rev-parse HEAD)"
.venv/bin/python lab.py probe staging v1
.venv/bin/python lab.py sync production-like
.venv/bin/python lab.py wait production-like "$(git rev-parse HEAD)"
.venv/bin/python lab.py probe production-like v1

# Argo CD a chartot rendereli, de nem hoz létre Helm release-történetet.
bash scripts/h.sh list -n staging
bash scripts/h.sh list -n production-like
