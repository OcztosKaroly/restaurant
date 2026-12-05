#!/usr/bin/env bash
set -euo pipefail

environment="prod"
case "${1:-}" in
  "") ;;
  --dev) environment="dev" ;;
  --test) environment="test" ;;
  --prod) environment="prod" ;;
  *) echo "Usage: $0 [--dev|--test|--prod]" >&2; exit 2 ;;
esac

if ! command -v kubectl >/dev/null 2>&1; then
  echo "kubectl is required." >&2
  exit 1
fi

if [[ "${environment}" == "dev" ]]; then
  bash "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/deploy/kubernetes/dev/metrics-port-forward.sh" stop
  if ! command -v kind >/dev/null 2>&1; then
    echo "kind is required for dev cleanup." >&2
    exit 1
  fi
  if kind get clusters | grep -Fxq restaurant-dev; then
    echo "Deleting the restaurant-dev cluster also removes Argo CD, the restaurant Helm release, MongoDB, Prometheus, Grafana, kube-state-metrics, and in-cluster PVC data."
    kind delete cluster --name restaurant-dev
    echo "Deleted the restaurant-dev cluster and all listed in-cluster resources."
  else
    echo "The restaurant-dev Kind cluster does not exist; skipping in-cluster resource deletion."
  fi
  docker image rm restaurant-backend:dev restaurant-frontend:dev --force >/dev/null 2>&1 || true
else
  kubectl delete namespace "restaurant-${environment}" --ignore-not-found
fi

if [[ "${environment}" == "dev" ]]; then
  echo "Kubernetes dev cleanup completed."
else
  echo "Kubernetes ${environment} environment was removed."
fi
