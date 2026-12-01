#!/usr/bin/env bash
set -euo pipefail

argocd_version="v3.6.1"
manifest_url="https://raw.githubusercontent.com/argoproj/argo-cd/${argocd_version}/manifests/install.yaml"

command -v kubectl >/dev/null 2>&1 || {
  echo "kubectl is required to install Argo CD." >&2
  exit 1
}

kubectl create namespace argocd --dry-run=client -o yaml | kubectl apply -f -
kubectl apply --server-side --force-conflicts -n argocd -f "${manifest_url}"
kubectl -n argocd rollout status deployment/argocd-server --timeout=300s
echo "Argo CD ${argocd_version} is ready in the argocd namespace."
