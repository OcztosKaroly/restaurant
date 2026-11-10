#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
export PATH="$PWD/.tools:$PATH"
wait_timeout="${FAZIS_WAIT_TIMEOUT:-90s}"

pause_for_explanation() {
  if [[ -t 0 ]]; then
    read -r -p "Ellenőrizd: staging=v2, production-like=v1. Enterrel folytasd a kézi production synchet. "
  fi
}

# A már előre elkészített v2 image-et először csak stagingben deklaráljuk.
# Promotion közben nem építünk új image-et.
.venv/bin/python - <<'PY'
from pathlib import Path
p = Path('chart/values-staging.yaml')
text = p.read_text()
if 'tag: v1' not in text:
    raise SystemExit('A staging image-tag nem v1; ehhez a fázishoz helyreállt baseline kell.')
p.write_text(text.replace('tag: v1', 'tag: v2', 1))
PY
git diff -- chart/values-staging.yaml
.venv/bin/python lab.py publish "Validate v2 in staging"
.venv/bin/python lab.py refresh staging
.venv/bin/python lab.py wait staging "$(git rev-parse HEAD)"
.venv/bin/python lab.py probe staging v2
.venv/bin/python lab.py probe production-like v1

# Az ellenőrzött v2 tag ezután a production-like values fájlba kerül. A
# környezet kézi policyje miatt a Git-változás még nem telepít automatikusan.
.venv/bin/python - <<'PY'
from pathlib import Path
p = Path('chart/values-production-like.yaml')
text = p.read_text()
if 'tag: v1' not in text:
    raise SystemExit('A production-like image-tag nem v1; a promotiont ne futtasd ismételten.')
p.write_text(text.replace('tag: v1', 'tag: v2', 1))
PY
git diff -- chart/values-production-like.yaml
.venv/bin/python lab.py publish "Promote tested v2 without rebuilding"
production_commit="$(git rev-parse HEAD)"
.venv/bin/python lab.py refresh production-like
bash scripts/k.sh -n argocd wait application/api-production-like \
  "--for=jsonpath={.status.sync.revision}=$production_commit" --timeout="$wait_timeout"
bash scripts/k.sh -n argocd wait application/api-production-like \
  "--for=jsonpath={.status.sync.status}=OutOfSync" --timeout="$wait_timeout"
bash scripts/k.sh -n argocd get applications
.venv/bin/python lab.py probe production-like v1
pause_for_explanation

# A külön kiadási döntés után mindkét környezet v2-t futtat. Az imageID-k
# összehasonlítása bizonyítja, hogy ugyanaz az artifact került tovább.
.venv/bin/python lab.py sync production-like
.venv/bin/python lab.py wait production-like "$(git rev-parse HEAD)"
.venv/bin/python lab.py probe production-like v2
bash scripts/k.sh -n staging get pods \
  -o custom-columns='POD:.metadata.name,IMAGE:.spec.containers[0].image,IMAGE_ID:.status.containerStatuses[0].imageID'
bash scripts/k.sh -n production-like get pods \
  -o custom-columns='POD:.metadata.name,IMAGE:.spec.containers[0].image,IMAGE_ID:.status.containerStatuses[0].imageID'
.venv/bin/python lab.py observe promoted
