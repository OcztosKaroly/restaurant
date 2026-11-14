#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
export PATH="$PWD/.tools:$PATH"
wait_timeout="${FAZIS_WAIT_TIMEOUT:-90s}"

pause_for_explanation() {
  if [[ -t 0 ]]; then
    read -r -p "Ellenőrizd: a forrásból törölt ConfigMap prune=false mellett még létezik. Enterrel engedélyezd a prune-t. "
  fi
}

# Egy adat nélküli, kizárólag oktatási ConfigMapet adunk a fenntartott
# állapothoz. A staging auto-syncje létrehozza az objektumot.
if [[ -e chart/templates/prune-marker.yaml ]]; then
  echo "A prune-marker forrásfájl már létezik; ne futtasd ismételten ezt a fázist." >&2
  exit 1
fi
cat > chart/templates/prune-marker.yaml <<'YAML'
apiVersion: v1
kind: ConfigMap
metadata:
  name: prune-marker
data:
  purpose: disposable-teaching-object
YAML
.venv/bin/python lab.py publish "Add disposable pruning marker"
.venv/bin/python lab.py refresh staging
.venv/bin/python lab.py wait staging "$(git rev-parse HEAD)"
bash scripts/k.sh -n staging get configmap prune-marker

# A forrásfájlt eltávolítjuk, de prune=false mellett az élő objektum még
# megmarad. Ez különválasztja a szinkronizációt és a törlési engedélyt.
rm chart/templates/prune-marker.yaml
.venv/bin/python lab.py publish "Remove marker from desired state"
removal_commit="$(git rev-parse HEAD)"
.venv/bin/python lab.py refresh staging
bash scripts/k.sh -n argocd wait application/api-staging \
  "--for=jsonpath={.status.sync.revision}=$removal_commit" --timeout="$wait_timeout"
bash scripts/k.sh -n argocd wait application/api-staging \
  "--for=jsonpath={.status.sync.status}=OutOfSync" --timeout="$wait_timeout"
bash scripts/k.sh -n argocd get applications
bash scripts/k.sh -n staging get configmap prune-marker
pause_for_explanation

# Most kifejezetten engedélyezzük a prune-t. Az utolsó `get` NotFound hibája
# bizonyítja a ConfigMap törlését, ezért azt elvárt eredményként kezeljük.
bash scripts/k.sh -n argocd patch application api-staging --type=merge \
  -p '{"spec":{"syncPolicy":{"automated":{"selfHeal":true,"prune":true}}}}'
.venv/bin/python lab.py refresh staging
.venv/bin/python lab.py wait staging "$(git rev-parse HEAD)"
if prune_output="$(bash scripts/k.sh -n staging get configmap prune-marker 2>&1)"; then
  echo "A prune-marker váratlanul megmaradt a prune engedélyezése után." >&2
  exit 1
else
  prune_status=$?
  if grep -q 'NotFound' <<<"$prune_output"; then
    printf '%s\n' "$prune_output"
    echo "Várt eredmény: a prune-marker ConfigMap már nem található."
  else
    printf '%s\n' "$prune_output" >&2
    echo "A ConfigMap lekérdezése hibázott, de az eredmény nem NotFound." >&2
    exit "$prune_status"
  fi
fi
