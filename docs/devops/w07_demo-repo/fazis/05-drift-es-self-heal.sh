#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
export PATH="$PWD/.tools:$PATH"
wait_timeout="${FAZIS_WAIT_TIMEOUT:-90s}"

pause_for_explanation() {
  if [[ -t 0 ]]; then
    read -r -p "Figyeld meg: 5 replika, OutOfSync, de működő API. Enterrel engedélyezd a self-healt. "
  fi
}

# Kézzel ötre skálázzuk a staging Deploymentet. A forrás továbbra is kettőt
# kér, de a kezdeti kézi policy még nem állítja vissza az eltérést.
bash scripts/k.sh -n staging scale deployment/api --replicas=5
bash scripts/k.sh -n staging rollout status deployment/api --timeout=90s
.venv/bin/python lab.py refresh staging
bash scripts/k.sh -n argocd wait application/api-staging \
  "--for=jsonpath={.status.sync.status}=OutOfSync" --timeout="$wait_timeout"
bash scripts/k.sh -n argocd get applications
bash scripts/k.sh -n staging get deployment api
.venv/bin/python lab.py probe staging v1
pause_for_explanation

# Tudatosan bekapcsoljuk az automatikus syncet és a self-healt, miközben a prune
# kikapcsolva marad. A wait után ismét a Gitben deklarált 2 replika fut.
bash scripts/k.sh -n argocd patch application api-staging --type=merge \
  -p '{"spec":{"syncPolicy":{"automated":{"selfHeal":true,"prune":false}}}}'
.venv/bin/python lab.py wait staging "$(git rev-parse HEAD)"
bash scripts/k.sh -n staging get deployment api

# Ugyanazon commit mellett ismét driftet hozunk létre. Ezúttal a self-heal
# emberi sync nélkül visszaállítja a két replikát.
bash scripts/k.sh -n staging scale deployment/api --replicas=5
.venv/bin/python lab.py refresh staging
.venv/bin/python lab.py wait staging "$(git rev-parse HEAD)"
bash scripts/k.sh -n staging get deployment api
