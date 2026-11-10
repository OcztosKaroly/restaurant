#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
cluster_name="${CLUSTER_NAME:-devops06}"
[[ "$cluster_name" == devops06 && "${1:-}" == --confirm && "${2:-}" == devops06 ]] || { echo 'Only explicit --confirm devops06 is accepted.' >&2; exit 2; }
bash scripts/k.sh get nodes
"${KIND_BIN:-kind}" get clusters | grep -Fx "$cluster_name"
"${KIND_BIN:-kind}" delete cluster --name "$cluster_name" --kubeconfig "$PWD/.local/kubeconfig"
echo 'Only the devops06 laboratory cluster was removed; local sources and reports remain.'
