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

repository_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
kubernetes_root="${repository_root}/deploy/kubernetes"

if [[ "${environment}" == "dev" ]]; then
  cluster_name="restaurant-dev"
  if ! kind get clusters | grep -Fxq "${cluster_name}"; then
    kind create cluster --name "${cluster_name}" --config "${kubernetes_root}/dev/kind-config.yaml"
  else
    port_mappings="$(docker port "${cluster_name}-control-plane")"
    if [[ "${port_mappings}" != *:7400* || "${port_mappings}" != *:7401* || "${port_mappings}" != *:27017* ]]; then
      echo "The existing kind cluster has no restaurant dev port mappings. Run ./cleanup.sh --dev, then start again." >&2
      exit 1
    fi
  fi
  kubectl config use-context "kind-${cluster_name}"
  docker build -t restaurant-backend:dev -f "${repository_root}/server/Dockerfile.production" "${repository_root}/server"
  docker build -t restaurant-frontend:dev "${repository_root}/client"
  kind load docker-image restaurant-backend:dev --name "${cluster_name}"
  kind load docker-image restaurant-frontend:dev --name "${cluster_name}"
  namespace="restaurant-dev"
  kubectl apply -f "${kubernetes_root}/dev/namespace.yaml"
  mongo_password="$(openssl rand -hex 24)"
  jwt_secret="$(openssl rand -hex 48)"
  refresh_pepper="$(openssl rand -hex 48)"
  kubectl -n "${namespace}" create secret generic restaurant-runtime-secrets \
    --from-literal=MONGO_INITDB_ROOT_USERNAME=root \
    --from-literal=MONGO_INITDB_ROOT_PASSWORD="${mongo_password}" \
    --from-literal=JWT_SECRET="${jwt_secret}" \
    --from-literal=REFRESH_TOKEN_PEPPER="${refresh_pepper}" \
    --dry-run=client -o yaml | kubectl apply -f -
else
  namespace="restaurant-${environment}"
  kubectl apply -f "${kubernetes_root}/${environment}/namespace.yaml"
  mongo_password="$(openssl rand -hex 24)"
  jwt_secret="$(openssl rand -hex 48)"
  refresh_pepper="$(openssl rand -hex 48)"
  kubectl -n "${namespace}" create secret generic restaurant-runtime-secrets \
    --from-literal=MONGO_INITDB_ROOT_USERNAME=root \
    --from-literal=MONGO_INITDB_ROOT_PASSWORD="${mongo_password}" \
    --from-literal=JWT_SECRET="${jwt_secret}" \
    --from-literal=REFRESH_TOKEN_PEPPER="${refresh_pepper}" \
    --dry-run=client -o yaml | kubectl apply -f -
  if [[ -n "${GHCR_USERNAME:-}" || -n "${GHCR_TOKEN:-}" ]]; then
    if [[ -z "${GHCR_USERNAME:-}" || -z "${GHCR_TOKEN:-}" ]]; then
      echo "Set both GHCR_USERNAME and GHCR_TOKEN, or neither." >&2
      exit 1
    fi
    kubectl -n "${namespace}" create secret docker-registry ghcr-pull-secret \
      --docker-server=ghcr.io --docker-username="${GHCR_USERNAME}" --docker-password="${GHCR_TOKEN}" \
      --dry-run=client -o yaml | kubectl apply -f -
  fi
fi

kubectl apply -k "${kubernetes_root}/${environment}"
for label in restaurant-mongo restaurant-backend restaurant-frontend; do
  kubectl -n "${namespace}" wait --for=condition=ready pod \
    -l "app.kubernetes.io/name=${label}" --timeout=180s
done
echo "Kubernetes ${environment} environment is ready."
if [[ "${environment}" == "dev" ]]; then
  echo "Frontend and browser API: http://localhost:7400"
  echo "Direct backend health: http://localhost:7401/api/health"
fi
