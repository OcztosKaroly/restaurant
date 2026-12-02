$ErrorActionPreference = 'Stop'

$argocdVersion = 'v3.6.1'
$manifestUrl = "https://raw.githubusercontent.com/argoproj/argo-cd/$argocdVersion/manifests/install.yaml"

if (-not (Get-Command kubectl -ErrorAction SilentlyContinue)) {
    throw 'kubectl is required to install Argo CD.'
}

kubectl create namespace argocd --dry-run=client -o yaml | kubectl apply -f -
if ($LASTEXITCODE -ne 0) { throw 'Failed to create the argocd namespace.' }

kubectl apply --server-side --force-conflicts -n argocd -f $manifestUrl
if ($LASTEXITCODE -ne 0) { throw "Failed to apply Argo CD $argocdVersion." }

kubectl -n argocd rollout status deployment/argocd-server --timeout=300s
if ($LASTEXITCODE -ne 0) { throw 'Argo CD server did not become ready.' }

Write-Host "Argo CD $argocdVersion is ready in the argocd namespace."
