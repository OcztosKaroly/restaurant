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
  if ! command -v kind >/dev/null 2>&1; then
    echo "kind is required for dev cleanup." >&2
    exit 1
  fi
  if kind get clusters | grep -Fxq restaurant-dev; then
    kind delete cluster --name restaurant-dev
  fi
  docker image rm restaurant-backend:dev restaurant-frontend:dev --force >/dev/null 2>&1 || true
else
  kubectl delete namespace "restaurant-${environment}" --ignore-not-found
fi

echo "Kubernetes ${environment} environment was removed."
