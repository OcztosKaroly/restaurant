#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
export PATH="$PWD/.tools:$PATH"
wait_timeout="${FAZIS_WAIT_TIMEOUT:-90s}"
poll_attempts="${FAZIS_POLL_ATTEMPTS:-45}"
poll_interval="${FAZIS_POLL_INTERVAL:-2}"

pause_for_explanation() {
  if [[ -t 0 ]]; then
    read -r -p "Vizsgáld meg a Pod-eseményeket az agenttel, majd nyomj Entert a tartós javításhoz. "
  fi
}

wait_for_missing_image_error() {
  local attempt pod_states=''
  for ((attempt = 1; attempt <= poll_attempts; attempt++)); do
    pod_states="$(bash scripts/k.sh -n staging get pods -l app=api \
      -o 'jsonpath={range .items[*]}{.spec.containers[0].image}{"="}{.status.containerStatuses[0].state.waiting.reason}{"\n"}{end}')"
    if grep -qx 'week08-api:missing=ErrImageNeverPull' <<<"$pod_states"; then
      return 0
    fi
    if (( attempt < poll_attempts )); then
      sleep "$poll_interval"
    fi
  done
  printf '%s\n' "$pod_states" >&2
  echo "Nem jelent meg időben a week08-api:missing Pod ErrImageNeverPull állapota." >&2
  return 1
}

# A hibát most a fenntartott Git-forrásba írjuk. Csak a staging image-tagje
# változik; a többi környezeti érték érintetlen marad.
.venv/bin/python - <<'PY'
from pathlib import Path
p = Path('chart/values-staging.yaml')
text = p.read_text()
if 'tag: v1' not in text:
    raise SystemExit('A staging image-tag nem v1; ehhez a fázishoz friss, sorrendben futtatott labor kell.')
p.write_text(text.replace('tag: v1', 'tag: missing', 1))
PY
git diff -- chart/values-staging.yaml
.venv/bin/python lab.py publish "Introduce missing image in staging"
bad_commit="$(git rev-parse HEAD)"
.venv/bin/python lab.py refresh staging

# A refresh csak kérés, ezért előbb megvárjuk, hogy Argo CD a hibás commitot
# hasonlítsa, majd hogy a hiányzó image ténylegesen a Deploymentbe kerüljön.
# Healthy állapotra itt szándékosan nem várunk.
bash scripts/k.sh -n argocd wait application/api-staging \
  "--for=jsonpath={.status.sync.revision}=$bad_commit" --timeout="$wait_timeout"
bash scripts/k.sh -n staging wait deployment/api \
  "--for=jsonpath={.spec.template.spec.containers[0].image}=week08-api:missing" \
  --timeout="$wait_timeout"
wait_for_missing_image_error

# A manifest alkalmazása sikerülhet, ezért az Application lehet Synced, miközben
# az új Pod nem indul. A régi v1 Podok még kiszolgálhatják a Service-t.
bash scripts/k.sh -n argocd get applications
bash scripts/k.sh -n staging get pods
bash scripts/k.sh -n staging get events --sort-by=.metadata.creationTimestamp
.venv/bin/python lab.py probe staging v1
pause_for_explanation
.venv/bin/python lab.py observe git-broken

# Nem Helm rollbacket végzünk: kizárólag az ebben a fázisban létrehozott,
# eltett hashű hibás commitot reverteljük, majd a javított szándékot pusholjuk.
git show --stat "$bad_commit"
git revert --no-edit "$bad_commit"
git push origin main
.venv/bin/python lab.py refresh staging
.venv/bin/python lab.py wait staging "$(git rev-parse HEAD)"
.venv/bin/python lab.py probe staging v1
.venv/bin/python lab.py observe git-recovered
