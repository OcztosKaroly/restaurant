#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
cluster_name="${CLUSTER_NAME:-devops06}"
[[ "$cluster_name" == devops06 || "$cluster_name" == devops06-audit-* ]] || exit 2
kind_bin="${KIND_BIN:-kind}"
if "$kind_bin" get clusters | grep -Fxq "$cluster_name"; then
  echo 'Cluster already exists; not modifying it. Use your existing lab copy or a unique audit name.' >&2
  exit 2
fi
mkdir -p .local
chmod 700 .local
"$kind_bin" create cluster --name "$cluster_name" --config kind.yaml \
  --kubeconfig "$PWD/.local/kubeconfig" --wait 120s \
  --image kindest/node:v1.34.11@sha256:44e222ee2132dab25ff87301682f89eb82c7880ea3a1bf543bfe9708fd08d67d
chmod 600 .local/kubeconfig
bash scripts/k.sh get nodes
