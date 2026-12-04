$ErrorActionPreference = 'Stop'

$arguments = @($args)
if ($arguments.Count -gt 1 -or ($arguments.Count -eq 1 -and $arguments[0] -notin @('--dev', '--test', '--prod'))) {
    throw 'Usage: .\stop.ps1 [--dev|--test|--prod]'
}

$environment = switch ($arguments[0]) {
    '--dev' { 'dev'; break }
    '--test' { 'test'; break }
    default { 'prod' }
}

$namespace = "restaurant-$environment"
if ($environment -eq 'dev') {
    & (Join-Path $PSScriptRoot 'deploy\kubernetes\dev\metrics-port-forward.ps1') stop
}
kubectl -n $namespace scale deployment/restaurant-backend deployment/restaurant-frontend statefulset/restaurant-mongo --replicas=0
if ($LASTEXITCODE -ne 0) {
    throw "Failed to stop the $environment workloads."
}

Write-Host "Kubernetes $environment workloads were stopped. Namespace, PVCs and Secrets were preserved."
