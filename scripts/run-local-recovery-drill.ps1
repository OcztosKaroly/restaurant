[CmdletBinding()]
param(
    [ValidateRange(60, 600)]
    [int]$RecoveryTimeoutSeconds = 180
)

$ErrorActionPreference = 'Stop'
$expectedContext = 'kind-restaurant-dev'
$namespace = 'restaurant-dev'
$repositoryRoot = Split-Path -Parent $PSScriptRoot
$loadRunner = Join-Path $PSScriptRoot 'run-reliability-load.ps1'
$resultDirectory = Join-Path $repositoryRoot 'tmp\reliability'
$evidenceDirectory = Join-Path $repositoryRoot 'docs\projectdocuments\09-reliability-and-recovery\evidence'
$readinessUrl = 'http://127.0.0.1:7401/api/health/ready'

function Invoke-Kubectl {
    param([string[]]$Arguments)

    $output = & kubectl @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "kubectl $($Arguments -join ' ') failed with exit code $LASTEXITCODE. $output"
    }
    return $output
}

function Get-HttpStatusCode {
    param([string]$Uri)

    try {
        $response = Invoke-WebRequest -Uri $Uri -TimeoutSec 5 -UseBasicParsing
        return [int]$response.StatusCode
    }
    catch {
        if ($_.Exception.Response -and $_.Exception.Response.StatusCode) {
            return [int]$_.Exception.Response.StatusCode
        }
        if ($_.Exception -is [System.Net.WebException]) {
            return 0
        }
        throw
    }
}

function Wait-ForReadiness {
    param(
        [int]$ExpectedStatus,
        [int]$TimeoutSeconds
    )

    $deadline = [DateTimeOffset]::UtcNow.AddSeconds($TimeoutSeconds)
    do {
        if ((Get-HttpStatusCode -Uri $readinessUrl) -eq $ExpectedStatus) {
            return [DateTimeOffset]::UtcNow
        }
        Start-Sleep -Seconds 2
    } while ([DateTimeOffset]::UtcNow -lt $deadline)

    throw "Backend readiness did not reach HTTP $ExpectedStatus within $TimeoutSeconds seconds."
}

function Wait-ForBookingAvailability {
    param(
        [string]$RestaurantId,
        [string]$Date,
        [int]$TimeoutSeconds
    )

    $escapedId = [uri]::EscapeDataString($RestaurantId)
    $uri = "http://127.0.0.1:7401/api/restaurants/$escapedId/booking-availability?date=$Date&partySize=1"
    $deadline = [DateTimeOffset]::UtcNow.AddSeconds($TimeoutSeconds)
    do {
        if ((Get-HttpStatusCode -Uri $uri) -eq 200) {
            $body = Invoke-RestMethod -Uri $uri -TimeoutSec 5
            $availableSlots = @($body.slots | Where-Object { $_.isAvailable -eq $true })
            if ($availableSlots.Count -gt 0) {
                return [DateTimeOffset]::UtcNow
            }
        }
        Start-Sleep -Seconds 2
    } while ([DateTimeOffset]::UtcNow -lt $deadline)

    throw "Booking availability did not recover for the baseline target within $TimeoutSeconds seconds."
}

function Read-PhaseSummary {
    param([string]$Phase)

    $path = Join-Path $resultDirectory "$Phase.json"
    if (-not (Test-Path -LiteralPath $path)) {
        throw "The $Phase summary is missing: $path"
    }
    return Get-Content -LiteralPath $path -Raw | ConvertFrom-Json
}

$context = (Invoke-Kubectl -Arguments @('config', 'current-context')).Trim()
if ($context -ne $expectedContext) {
    throw "Refusing to stop MongoDB: expected Kubernetes context '$expectedContext', got '$context'."
}

$null = Invoke-Kubectl -Arguments @('get', 'namespace', $namespace)
$statefulSet = Invoke-Kubectl -Arguments @(
    'get', 'statefulset', 'restaurant-mongo', '-n', $namespace, '-o', 'json'
) | ConvertFrom-Json
if ($statefulSet.spec.replicas -ne 1 -or $statefulSet.status.readyReplicas -ne 1) {
    throw 'The drill requires exactly one ready MongoDB replica before it begins.'
}

$mongoPvc = Invoke-Kubectl -Arguments @(
    'get', 'pvc', 'mongo-data-restaurant-mongo-0', '-n', $namespace, '-o', 'json'
) | ConvertFrom-Json
if ($mongoPvc.status.phase -ne 'Bound') {
    throw 'The MongoDB PVC is not Bound; refusing to run the outage drill.'
}
if ((Get-HttpStatusCode -Uri $readinessUrl) -ne 200) {
    throw 'The local backend must be ready before the baseline phase.'
}

New-Item -ItemType Directory -Force -Path $resultDirectory | Out-Null
New-Item -ItemType Directory -Force -Path $evidenceDirectory | Out-Null
Write-Host 'Running baseline load profile...'
& $loadRunner -Phase baseline
$baseline = Read-PhaseSummary -Phase 'baseline'
$targetSelection = $baseline.targetSelection
if (-not $targetSelection.restaurantId -or -not $targetSelection.date) {
    throw 'The baseline summary does not contain a valid target selection.'
}

$failureStartedAt = $null
$mongoPodDeletedAt = $null
$mongoReadyAt = $null
$readinessRestoredAt = $null
$bookingAvailabilityRestoredAt = $null
$outage = $null
$mustRestoreMongo = $false

try {
    $failureStartedAt = [DateTimeOffset]::UtcNow
    $mustRestoreMongo = $true
    $null = Invoke-Kubectl -Arguments @(
        'scale', 'statefulset/restaurant-mongo', '-n', $namespace, '--replicas=0'
    )
    $null = Invoke-Kubectl -Arguments @(
        'wait', '--for=delete', 'pod/restaurant-mongo-0', '-n', $namespace, '--timeout=90s'
    )
    $mongoPodDeletedAt = [DateTimeOffset]::UtcNow
    $null = Wait-ForReadiness -ExpectedStatus 503 -TimeoutSeconds 90

    Write-Host 'Running the same read-only load profile during the confirmed MongoDB outage...'
    & $loadRunner -Phase outage
    $outage = Read-PhaseSummary -Phase 'outage'
}
finally {
    if ($mustRestoreMongo) {
        Write-Host 'Restoring the MongoDB StatefulSet to one replica...'
        $null = Invoke-Kubectl -Arguments @(
            'scale', 'statefulset/restaurant-mongo', '-n', $namespace, '--replicas=1'
        )
        $null = Invoke-Kubectl -Arguments @(
            'rollout', 'status', 'statefulset/restaurant-mongo', '-n', $namespace,
            "--timeout=$($RecoveryTimeoutSeconds)s"
        )
        $mongoReadyAt = [DateTimeOffset]::UtcNow
        $readinessRestoredAt = Wait-ForReadiness `
            -ExpectedStatus 200 `
            -TimeoutSeconds $RecoveryTimeoutSeconds
        $bookingAvailabilityRestoredAt = Wait-ForBookingAvailability `
            -RestaurantId $targetSelection.restaurantId `
            -Date $targetSelection.date `
            -TimeoutSeconds $RecoveryTimeoutSeconds
    }
}

if (-not $outage) {
    throw 'The outage phase did not complete; MongoDB was restored, but the comparison cannot be produced.'
}

Write-Host 'Running the same load profile after recovery...'
& $loadRunner -Phase recovery
$recovery = Read-PhaseSummary -Phase 'recovery'

$rtoSeconds = [Math]::Round(
    ($bookingAvailabilityRestoredAt - $failureStartedAt).TotalSeconds,
    3
)
$evidence = [ordered]@{
    recordedAt = [DateTimeOffset]::UtcNow.ToString('o')
    scope = 'Local development drill; no PVC deletion or database data loss was performed.'
    environment = [ordered]@{
        kubernetesContext = $expectedContext
        namespace = $namespace
        mongoStatefulSet = 'restaurant-mongo'
        mongoPvcRetained = $true
        loadTarget = 'http://127.0.0.1:7401/api'
        k6Image = $baseline.k6Image
    }
    targetSelection = $targetSelection
    workload = $baseline.workload
    timeline = [ordered]@{
        failureStartedAt = $failureStartedAt.ToString('o')
        mongoPodDeletedAt = $mongoPodDeletedAt.ToString('o')
        mongoReadyAt = $mongoReadyAt.ToString('o')
        readinessRestoredAt = $readinessRestoredAt.ToString('o')
        bookingAvailabilityRestoredAt = $bookingAvailabilityRestoredAt.ToString('o')
    }
    serviceRto = [ordered]@{
        scenario = 'MongoDB dependency outage with the existing PVC retained'
        outageReadinessStatus = 503
        recoveredReadinessStatus = 200
        recoveredBookingAvailabilityStatus = 200
        start = 'MongoDB scale-down request issued'
        end = 'Readiness and baseline-target booking availability returned HTTP 200'
        seconds = $rtoSeconds
        targetSeconds = 900
        targetMet = ($rtoSeconds -le 900)
    }
    phases = [ordered]@{
        baseline = $baseline
        outage = $outage
        recovery = $recovery
    }
    limitations = @(
        'The MongoDB PVC was retained; this does not test recovery after storage loss.',
        'This service-RTO measurement does not include restoring MongoDB data from a backup.',
        'The load was short, read-only, and limited to the local development cluster.',
        'The measured service RTO excludes the subsequent 60-second recovery load run.'
    )
}

$stamp = [DateTimeOffset]::UtcNow.UtcDateTime.ToString(
    "yyyy-MM-dd'T'HH-mm-ss'Z'",
    [System.Globalization.CultureInfo]::InvariantCulture
)
$evidencePath = Join-Path $evidenceDirectory "$stamp-local-reliability-drill.json"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$evidenceJson = $evidence | ConvertTo-Json -Depth 20
[System.IO.File]::WriteAllText($evidencePath, $evidenceJson, $utf8NoBom)

Write-Host "Measured service RTO: $rtoSeconds seconds (target: <= 900 seconds)."
Write-Host "Comparison evidence: $evidencePath"
