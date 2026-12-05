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

if [[ "${environment}" == "dev" ]]; then
  bash "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/deploy/kubernetes/dev/metrics-port-forward.sh" stop
fi

kubectl -n "restaurant-${environment}" scale \
  deployment/restaurant-backend \
  deployment/restaurant-frontend \
  statefulset/restaurant-mongo \
  --replicas=0

echo "Kubernetes ${environment} workloads were stopped. Namespace, PVCs and Secrets were preserved."
