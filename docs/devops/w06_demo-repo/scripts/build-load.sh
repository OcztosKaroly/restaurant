#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
cluster_name="${CLUSTER_NAME:-devops06}"
bash scripts/k.sh get nodes
for version in 1 2; do
  docker build --build-arg "APP_VERSION=$version" -t "k8s06:$version" .
  "${KIND_BIN:-kind}" load docker-image "k8s06:$version" --name "$cluster_name"
done
