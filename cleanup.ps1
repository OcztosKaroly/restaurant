$ErrorActionPreference = 'Stop'

$arguments = @($args)
if ($arguments.Count -gt 1 -or ($arguments.Count -eq 1 -and $arguments[0] -notin @('--dev', '--test', '--prod'))) {
    throw 'Usage: .\cleanup.ps1 [--dev|--test|--prod]'
}

$environment = switch ($arguments[0]) {
    '--dev' { 'dev'; break }
    '--test' { 'test'; break }
    default { 'prod' }
}

if ($environment -eq 'dev') {
    & (Join-Path $PSScriptRoot 'deploy\kubernetes\dev\metrics-port-forward.ps1') stop
    $clusters = @(kind get clusters)
    if ($LASTEXITCODE -ne 0) { throw 'Failed to list kind clusters.' }
    if ($clusters -contains 'restaurant-dev') {
        Write-Host 'Deleting the restaurant-dev cluster also removes Argo CD, the restaurant Helm release, MongoDB, Prometheus, Grafana, kube-state-metrics, and in-cluster PVC data.'
        kind delete cluster --name restaurant-dev
        if ($LASTEXITCODE -ne 0) { throw 'Failed to delete the dev kind cluster.' }
        Write-Host 'Deleted the restaurant-dev cluster and all listed in-cluster resources.'
    } else {
        Write-Host 'The restaurant-dev Kind cluster does not exist; skipping in-cluster resource deletion.'
    }
    $localImages = @(docker image ls --format '{{.Repository}}:{{.Tag}}')
    $imagesToRemove = @('restaurant-backend:dev', 'restaurant-frontend:dev') |
        Where-Object { $localImages -contains $_ }
    if ($imagesToRemove.Count -gt 0) {
        docker image rm @imagesToRemove --force
        if ($LASTEXITCODE -ne 0) { throw 'Failed to remove the dev images.' }
    }
} else {
    kubectl delete namespace "restaurant-$environment" --ignore-not-found
    if ($LASTEXITCODE -ne 0) { throw "Failed to delete the restaurant-$environment namespace." }
}

if ($environment -eq 'dev') {
    Write-Host 'Kubernetes dev cleanup completed.'
} else {
    Write-Host "Kubernetes $environment environment was removed."
}
