$ErrorActionPreference = 'Stop'

$scriptArguments = @($args)
$environment = 'prod'
$environmentSpecified = $false
$metricsEnabled = $false
foreach ($argument in $scriptArguments) {
    switch ($argument) {
        '--dev' {
            if ($environmentSpecified) { throw 'Choose only one environment: --dev, --test, or --prod.' }
            $environment = 'dev'
            $environmentSpecified = $true
            break
        }
        '--test' {
            if ($environmentSpecified) { throw 'Choose only one environment: --dev, --test, or --prod.' }
            $environment = 'test'
            $environmentSpecified = $true
            break
        }
        '--prod' {
            if ($environmentSpecified) { throw 'Choose only one environment: --dev, --test, or --prod.' }
            $environment = 'prod'
            $environmentSpecified = $true
            break
        }
        '--metrics' {
            if ($metricsEnabled) { throw 'The --metrics option may only be specified once.' }
            $metricsEnabled = $true
            break
        }
        default { throw 'Usage: .\start.ps1 [--dev|--test|--prod] [--metrics]' }
    }
}
if ($metricsEnabled -and $environment -ne 'dev') {
    throw 'The --metrics option can only be used with --dev.'
}

$kubernetesRoot = Join-Path $PSScriptRoot 'deploy\kubernetes'
$environmentRoot = Join-Path $kubernetesRoot $environment
$helmChart = Join-Path $PSScriptRoot 'deploy\helm\restaurant'
$helmValues = Join-Path $helmChart "values.$environment.yaml"
$localEnvironmentFile = Join-Path $PSScriptRoot '.env.local'
& (Join-Path $PSScriptRoot 'scripts\check-prerequisites.ps1')
if ($LASTEXITCODE -ne 0) { throw 'Required local tools are missing or too old.' }
if (Test-Path $localEnvironmentFile) {
    foreach ($line in Get-Content $localEnvironmentFile) {
        if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$') {
            $name = $Matches[1]
            $value = $Matches[2].Trim()
            if (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'"))) {
                $value = $value.Substring(1, $value.Length - 2)
            }
            if (-not (Get-Item "Env:$name" -ErrorAction SilentlyContinue)) {
                Set-Item "Env:$name" $value
            }
        }
    }
}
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
    $argocdInstall = Join-Path $PSScriptRoot 'deploy\gitops\argocd\install.ps1'
    $argocdServer = kubectl -n argocd get deployment argocd-server --ignore-not-found
    if ($LASTEXITCODE -ne 0) { throw 'Failed to inspect the Argo CD installation.' }
    if (-not $argocdServer) {
        & $argocdInstall
        if ($LASTEXITCODE -ne 0) { throw 'Failed to install Argo CD for the dev environment.' }
    } else {
        kubectl -n argocd rollout status deployment/argocd-server --timeout=300s
        if ($LASTEXITCODE -ne 0) { throw 'Argo CD is not ready in the dev environment.' }
    }
    if (($env:ARGOCD_GITHUB_USERNAME -and -not $env:ARGOCD_GITHUB_TOKEN) -or ($env:ARGOCD_GITHUB_TOKEN -and -not $env:ARGOCD_GITHUB_USERNAME)) {
        throw 'Set both ARGOCD_GITHUB_USERNAME and ARGOCD_GITHUB_TOKEN in .env.local, or neither.'
    }
    $argocdRepositorySecret = kubectl -n argocd get secret restaurant-github-repository --ignore-not-found
    if ($LASTEXITCODE -ne 0) { throw 'Failed to inspect the Argo CD repository Secret.' }
    if ($env:ARGOCD_GITHUB_USERNAME -and $env:ARGOCD_GITHUB_TOKEN) {
        & kubectl -n argocd create secret generic restaurant-github-repository `
            --from-literal=type=git `
            --from-literal=url=https://github.com/OcztosKaroly/restaurant.git `
            --from-literal=username=$env:ARGOCD_GITHUB_USERNAME `
            --from-literal=password=$env:ARGOCD_GITHUB_TOKEN `
            --dry-run=client -o yaml | kubectl apply -f -
        if ($LASTEXITCODE -ne 0) { throw 'Failed to create the Argo CD repository Secret.' }
        kubectl -n argocd label secret restaurant-github-repository argocd.argoproj.io/secret-type=repository --overwrite
        if ($LASTEXITCODE -ne 0) { throw 'Failed to label the Argo CD repository Secret.' }
    } elseif (-not $argocdRepositorySecret) {
        throw 'Argo CD repository credentials are missing. Copy .env.local.example to .env.local, set ARGOCD_GITHUB_TOKEN, and start again.'
    }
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

if ($environment -eq 'dev') {
    foreach ($deploymentName in @('restaurant-backend', 'restaurant-frontend')) {
        kubectl -n $namespace rollout restart "deployment/$deploymentName"
        if ($LASTEXITCODE -ne 0) { throw "Failed to restart $deploymentName with the local dev image." }
        kubectl -n $namespace rollout status "deployment/$deploymentName" --timeout=180s
        if ($LASTEXITCODE -ne 0) { throw "$deploymentName did not become ready after the local image refresh." }
    }
}

$labelsToWait = @('restaurant-mongo', 'restaurant-backend', 'restaurant-frontend')
if ($environment -eq 'dev') {
    $labelsToWait = @('restaurant-mongo')
}
foreach ($label in $labelsToWait) {
    kubectl -n $namespace wait --for=condition=ready pod -l "app.kubernetes.io/name=$label" --timeout=180s
    if ($LASTEXITCODE -ne 0) { throw "The $label pod did not become ready." }
}

Write-Host "Kubernetes $environment environment is ready."
if ($environment -eq 'dev') {
    Write-Host 'Frontend and browser API: http://localhost:7400'
    Write-Host 'Direct backend health: http://localhost:7401/api/health'
}

if ($metricsEnabled) {
    & (Join-Path $PSScriptRoot 'deploy\kubernetes\dev\metrics-port-forward.ps1') start
}
