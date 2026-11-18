$ErrorActionPreference = 'Stop'

$arguments = @($args)
if ($arguments.Count -gt 1 -or ($arguments.Count -eq 1 -and $arguments[0] -notin @('--dev', '--test', '--prod'))) {
    throw 'Usage: .\start.ps1 [--dev|--test|--prod]'
}

$environment = switch ($arguments[0]) {
    '--dev' { 'dev'; break }
    '--test' { 'test'; break }
    default { 'prod' }
}

$kubernetesRoot = Join-Path $PSScriptRoot 'deploy\kubernetes'
$environmentRoot = Join-Path $kubernetesRoot $environment
$helmChart = Join-Path $PSScriptRoot 'deploy\helm\restaurant'
$helmValues = Join-Path $helmChart "values.$environment.yaml"
$applicationVersion = (Get-Content (Join-Path $PSScriptRoot 'VERSION') -Raw).Trim()
if ($applicationVersion -notmatch '^v\d+\.\d+\.\d+$') {
    throw 'VERSION must contain a SemVer release such as v1.0.1.'
}

if (-not (Get-Command helm -ErrorAction SilentlyContinue)) {
    throw 'Helm is required to start a Kubernetes environment.'
}

if ($environment -eq 'dev') {
    $clusterName = 'restaurant-dev'
    $kindConfig = Join-Path $environmentRoot 'kind-config.yaml'
    $clusters = @(kind get clusters)
    if ($LASTEXITCODE -ne 0) { throw 'Failed to list kind clusters.' }
    if ($clusters -notcontains $clusterName) {
        kind create cluster --name $clusterName --config $kindConfig
        if ($LASTEXITCODE -ne 0) { throw 'Failed to create the dev kind cluster.' }
    } else {
        $portMappings = @(docker port "$clusterName-control-plane")
        if ($LASTEXITCODE -ne 0 -or -not ($portMappings -match ':7400') -or -not ($portMappings -match ':7401') -or -not ($portMappings -match ':27017')) {
            throw 'The existing kind cluster has no restaurant dev port mappings. Run .\cleanup.ps1 --dev, then start again.'
        }
    }

    kubectl config use-context "kind-$clusterName"
    if ($LASTEXITCODE -ne 0) { throw 'Failed to select the dev kubectl context.' }
    docker build -t restaurant-backend:dev -f (Join-Path $PSScriptRoot 'server\Dockerfile.production') (Join-Path $PSScriptRoot 'server')
    if ($LASTEXITCODE -ne 0) { throw 'Failed to build the dev backend image.' }
    docker build -t restaurant-frontend:dev (Join-Path $PSScriptRoot 'client')
    if ($LASTEXITCODE -ne 0) { throw 'Failed to build the dev frontend image.' }
    kind load docker-image restaurant-backend:dev --name $clusterName
    if ($LASTEXITCODE -ne 0) { throw 'Failed to load the dev backend image.' }
    kind load docker-image restaurant-frontend:dev --name $clusterName
    if ($LASTEXITCODE -ne 0) { throw 'Failed to load the dev frontend image.' }
    $namespace = 'restaurant-dev'
    kubectl create namespace $namespace --dry-run=client -o yaml | kubectl apply -f -
    if ($LASTEXITCODE -ne 0) { throw 'Failed to create the dev namespace.' }
    $runtimeSecret = kubectl -n $namespace get secret restaurant-runtime-secrets --ignore-not-found
    if ($LASTEXITCODE -ne 0) { throw 'Failed to inspect the dev runtime Secret.' }
    if (-not $runtimeSecret) {
        $mongoPassword = [guid]::NewGuid().ToString('N')
        $jwtSecret = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
        $refreshPepper = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
        & kubectl -n $namespace create secret generic restaurant-runtime-secrets `
            --from-literal=MONGO_INITDB_ROOT_USERNAME=root `
            --from-literal=MONGO_INITDB_ROOT_PASSWORD=$mongoPassword `
            --from-literal=JWT_SECRET=$jwtSecret `
            --from-literal=REFRESH_TOKEN_PEPPER=$refreshPepper `
            --dry-run=client -o yaml | kubectl apply -f -
        if ($LASTEXITCODE -ne 0) { throw 'Failed to create the dev runtime Secret.' }
    }
} else {
    $namespace = "restaurant-$environment"
    kubectl create namespace $namespace --dry-run=client -o yaml | kubectl apply -f -
    if ($LASTEXITCODE -ne 0) { throw "Failed to create the $environment namespace." }
    $runtimeSecret = kubectl -n $namespace get secret restaurant-runtime-secrets --ignore-not-found
    if ($LASTEXITCODE -ne 0) { throw 'Failed to inspect the runtime Secret.' }
    if (-not $runtimeSecret) {
        $mongoPassword = [guid]::NewGuid().ToString('N')
        $jwtSecret = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
        $refreshPepper = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
        & kubectl -n $namespace create secret generic restaurant-runtime-secrets `
            --from-literal=MONGO_INITDB_ROOT_USERNAME=root `
            --from-literal=MONGO_INITDB_ROOT_PASSWORD=$mongoPassword `
            --from-literal=JWT_SECRET=$jwtSecret `
            --from-literal=REFRESH_TOKEN_PEPPER=$refreshPepper `
            --dry-run=client -o yaml | kubectl apply -f -
        if ($LASTEXITCODE -ne 0) { throw 'Failed to create the runtime Secret.' }
    }

    if (($env:GHCR_USERNAME -and -not $env:GHCR_TOKEN) -or ($env:GHCR_TOKEN -and -not $env:GHCR_USERNAME)) {
        throw 'Set both GHCR_USERNAME and GHCR_TOKEN, or neither.'
    }
    if ($env:GHCR_USERNAME -and $env:GHCR_TOKEN) {
        & kubectl -n $namespace create secret docker-registry ghcr-pull-secret `
            --docker-server=ghcr.io --docker-username=$env:GHCR_USERNAME --docker-password=$env:GHCR_TOKEN `
            --dry-run=client -o yaml | kubectl apply -f -
        if ($LASTEXITCODE -ne 0) { throw 'Failed to create the GHCR pull Secret.' }
    }
}

$helmArguments = @(
    'upgrade', '--install', 'restaurant', $helmChart,
    '--namespace', $namespace,
    '--create-namespace',
    '--values', $helmValues,
    '--wait',
    '--timeout', '180s'
)
if ($environment -eq 'test' -or $environment -eq 'prod') {
    $helmArguments += @(
        '--set-string', "applicationVersion=$applicationVersion",
        '--set-string', "images.backend.tag=$applicationVersion",
        '--set-string', "images.frontend.tag=$applicationVersion"
    )
}
helm @helmArguments
if ($LASTEXITCODE -ne 0) { throw "Failed to install the $environment Helm release." }

foreach ($label in @('restaurant-mongo', 'restaurant-backend', 'restaurant-frontend')) {
    kubectl -n $namespace wait --for=condition=ready pod -l "app.kubernetes.io/name=$label" --timeout=180s
    if ($LASTEXITCODE -ne 0) { throw "The $label pod did not become ready." }
}

Write-Host "Kubernetes $environment environment is ready."
if ($environment -eq 'dev') {
    Write-Host 'Frontend and browser API: http://localhost:7400'
    Write-Host 'Direct backend health: http://localhost:7401/api/health'
}
