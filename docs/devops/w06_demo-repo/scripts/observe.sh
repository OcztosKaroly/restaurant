#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
label="${1:-snapshot}"
[[ "$label" =~ ^[A-Za-z0-9_-]+$ ]] || exit 2
mkdir -p "reports/$label"
date -u +%Y-%m-%dT%H:%M:%SZ > "reports/$label/time.txt"
bash scripts/k.sh get pods,deploy,rs,svc -o wide > "reports/$label/objects.txt"
bash scripts/k.sh get pods -o json > "reports/$label/pods.json"
bash scripts/k.sh get endpointslices -l kubernetes.io/service-name=api -o json > "reports/$label/endpoints.json"
bash scripts/k.sh describe deployment api > "reports/$label/deployment.txt"
bash scripts/k.sh get events --sort-by=.metadata.creationTimestamp > "reports/$label/events.txt"
bash scripts/k.sh logs -l app=api --all-containers --prefix --tail=50 > "reports/$label/logs.txt"
echo "Saved reports/$label; Secret content and kubeconfig excluded."
