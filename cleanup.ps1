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
    $clusters = @(kind get clusters)
    if ($LASTEXITCODE -ne 0) { throw 'Failed to list kind clusters.' }
    if ($clusters -contains 'restaurant-dev') {
        kind delete cluster --name restaurant-dev
        if ($LASTEXITCODE -ne 0) { throw 'Failed to delete the dev kind cluster.' }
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

Write-Host "Kubernetes $environment environment was removed."
