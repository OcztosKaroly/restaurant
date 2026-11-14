#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ -f k8s/api.yaml ]] || {
  echo 'Missing k8s/api.yaml. Complete FELADAT.md before deploying; no cluster change was made.' >&2
  exit 2
}
bash scripts/k.sh apply -f k8s/namespace.yaml
python3 scripts/demo_token.py
bash scripts/k.sh create secret generic api-auth --from-file=api_token=.local/api_token --dry-run=client -o yaml | bash scripts/k.sh apply -f -
bash scripts/k.sh apply -f k8s/api.yaml
bash scripts/k.sh rollout status deployment/api --timeout=90s
bash scripts/k.sh wait --for=condition=Ready pod/probe --timeout=60s
