#!/usr/bin/env bash
set -euo pipefail

environment="prod"
environment_set=false
metrics_enabled=false
for argument in "$@"; do
  case "$argument" in
    --dev|--test|--prod)
      if [[ "$environment_set" == true ]]; then
        echo "Choose only one environment: --dev, --test, or --prod." >&2
        exit 2
      fi
      environment="${argument#--}"
      environment_set=true
      ;;
    --metrics)
      if [[ "$metrics_enabled" == true ]]; then
        echo "The --metrics option may only be specified once." >&2
        exit 2
      fi
      metrics_enabled=true
      ;;
    *)
      echo "Usage: $0 [--dev|--test|--prod] [--metrics]" >&2
      exit 2
      ;;
  esac
done
if [[ "$metrics_enabled" == true && "$environment" != "dev" ]]; then
  echo "The --metrics option can only be used with --dev." >&2
  exit 2
fi

repository_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
kubernetes_root="${repository_root}/deploy/kubernetes"
helm_chart="${repository_root}/deploy/helm/restaurant"
helm_values="${helm_chart}/values.${environment}.yaml"
local_environment_file="${repository_root}/.env.local"
"${repository_root}/scripts/check-prerequisites.sh"
if [[ -f "${local_environment_file}" ]]; then
  while IFS= read -r line || [[ -n "${line}" ]]; do
    if [[ "${line}" =~ ^[[:space:]]*([A-Za-z_][A-Za-z0-9_]*)[[:space:]]*=[[:space:]]*(.*)[[:space:]]*$ ]]; then
      name="${BASH_REMATCH[1]}"
      value="${BASH_REMATCH[2]}"
      if [[ "${value}" == \"*\" && "${value}" == *\" || "${value}" == \'*\' && "${value}" == *\' ]]; then
        value="${value:1:${#value}-2}"
      fi
      if [[ -z "${!name+x}" ]]; then
        export "${name}=${value}"
      fi
    fi
  done < "${local_environment_file}"
fi
application_version="$(tr -d '[:space:]' < "${repository_root}/VERSION")"
if [[ ! "${application_version}" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "VERSION must contain a SemVer release such as v1.0.1." >&2
  exit 1
fi

if ! command -v helm >/dev/null 2>&1; then
  echo "Helm is required to start a Kubernetes environment." >&2
  exit 1
fi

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
  argocd_install="${repository_root}/deploy/gitops/argocd/install.sh"
  argocd_server="$(kubectl -n argocd get deployment argocd-server --ignore-not-found)"
  if [[ -z "${argocd_server}" ]]; then
    "${argocd_install}"
  else
    kubectl -n argocd rollout status deployment/argocd-server --timeout=300s
  fi
  if { [[ -n "${ARGOCD_GITHUB_USERNAME:-}" ]] && [[ -z "${ARGOCD_GITHUB_TOKEN:-}" ]]; } ||
     { [[ -n "${ARGOCD_GITHUB_TOKEN:-}" ]] && [[ -z "${ARGOCD_GITHUB_USERNAME:-}" ]]; }; then
    echo "Set both ARGOCD_GITHUB_USERNAME and ARGOCD_GITHUB_TOKEN in .env.local, or neither." >&2
    exit 1
  fi
  argocd_repository_secret="$(kubectl -n argocd get secret restaurant-github-repository --ignore-not-found)"
  if [[ -n "${ARGOCD_GITHUB_USERNAME:-}" && -n "${ARGOCD_GITHUB_TOKEN:-}" ]]; then
    kubectl -n argocd create secret generic restaurant-github-repository \
      --from-literal=type=git \
      --from-literal=url=https://github.com/OcztosKaroly/restaurant.git \
      --from-literal=username="${ARGOCD_GITHUB_USERNAME}" \
      --from-literal=password="${ARGOCD_GITHUB_TOKEN}" \
      --dry-run=client -o yaml | kubectl apply -f -
    kubectl -n argocd label secret restaurant-github-repository \
      argocd.argoproj.io/secret-type=repository --overwrite
  elif [[ -z "${argocd_repository_secret}" ]]; then
    echo "Argo CD repository credentials are missing. Copy .env.local.example to .env.local, set ARGOCD_GITHUB_TOKEN, and start again." >&2
    exit 1
  fi
  docker build -t restaurant-backend:dev -f "${repository_root}/server/Dockerfile.production" "${repository_root}/server"
  docker build -t restaurant-frontend:dev "${repository_root}/client"
  kind load docker-image restaurant-backend:dev --name "${cluster_name}"
  kind load docker-image restaurant-frontend:dev --name "${cluster_name}"
  namespace="restaurant-dev"
  kubectl create namespace "${namespace}" --dry-run=client -o yaml | kubectl apply -f -
  if ! kubectl -n "${namespace}" get secret restaurant-runtime-secrets >/dev/null 2>&1; then
    mongo_password="$(openssl rand -hex 24)"
    jwt_secret="$(openssl rand -hex 48)"
    refresh_pepper="$(openssl rand -hex 48)"
    kubectl -n "${namespace}" create secret generic restaurant-runtime-secrets \
      --from-literal=MONGO_INITDB_ROOT_USERNAME=root \
      --from-literal=MONGO_INITDB_ROOT_PASSWORD="${mongo_password}" \
      --from-literal=JWT_SECRET="${jwt_secret}" \
      --from-literal=REFRESH_TOKEN_PEPPER="${refresh_pepper}" \
      --dry-run=client -o yaml | kubectl apply -f -
  fi
else
  namespace="restaurant-${environment}"
  kubectl create namespace "${namespace}" --dry-run=client -o yaml | kubectl apply -f -
  if ! kubectl -n "${namespace}" get secret restaurant-runtime-secrets >/dev/null 2>&1; then
    mongo_password="$(openssl rand -hex 24)"
    jwt_secret="$(openssl rand -hex 48)"
    refresh_pepper="$(openssl rand -hex 48)"
    kubectl -n "${namespace}" create secret generic restaurant-runtime-secrets \
      --from-literal=MONGO_INITDB_ROOT_USERNAME=root \
      --from-literal=MONGO_INITDB_ROOT_PASSWORD="${mongo_password}" \
      --from-literal=JWT_SECRET="${jwt_secret}" \
      --from-literal=REFRESH_TOKEN_PEPPER="${refresh_pepper}" \
      --dry-run=client -o yaml | kubectl apply -f -
  fi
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

helm_arguments=(
  upgrade --install restaurant "${helm_chart}"
  --namespace "${namespace}"
  --create-namespace
  --values "${helm_values}"
  --wait
  --timeout 180s
)
if [[ "${environment}" == "test" || "${environment}" == "prod" ]]; then
  helm_arguments+=(
    --set-string "applicationVersion=${application_version}"
    --set-string "images.backend.tag=${application_version}"
    --set-string "images.frontend.tag=${application_version}"
  )
fi
helm "${helm_arguments[@]}"
if [[ "${environment}" == "dev" ]]; then
  for deployment in restaurant-backend restaurant-frontend; do
    kubectl -n "${namespace}" rollout restart "deployment/${deployment}"
    kubectl -n "${namespace}" rollout status "deployment/${deployment}" --timeout=180s
  done
fi
if [[ "${environment}" == "dev" ]]; then
  labels=(restaurant-mongo)
else
  labels=(restaurant-mongo restaurant-backend restaurant-frontend)
fi
for label in "${labels[@]}"; do
  kubectl -n "${namespace}" wait --for=condition=ready pod \
    -l "app.kubernetes.io/name=${label}" --timeout=180s
done
echo "Kubernetes ${environment} environment is ready."
if [[ "${environment}" == "dev" ]]; then
  echo "Frontend and browser API: http://localhost:7400"
  echo "Direct backend health: http://localhost:7401/api/health"
fi

if [[ "$metrics_enabled" == true ]]; then
  bash "${repository_root}/deploy/kubernetes/dev/metrics-port-forward.sh" start
fi
