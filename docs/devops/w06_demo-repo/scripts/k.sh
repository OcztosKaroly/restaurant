#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
cluster_name="${CLUSTER_NAME:-devops06}"
[[ "$cluster_name" == devops06 || "$cluster_name" == devops06-audit-* ]] || { echo 'Refusing unrelated cluster name' >&2; exit 2; }
[[ -f .local/kubeconfig ]] || { echo 'Run cluster.sh first' >&2; exit 2; }
exec kubectl --kubeconfig "$PWD/.local/kubeconfig" --context "kind-$cluster_name" --namespace k8s06 "$@"
