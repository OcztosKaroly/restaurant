[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('baseline', 'outage', 'recovery')]
    [string]$Phase
)

$ErrorActionPreference = 'Stop'
$expectedContext = 'kind-restaurant-dev'
$repositoryRoot = Split-Path -Parent $PSScriptRoot
$resultDirectory = Join-Path $repositoryRoot 'tmp\reliability'
$targetFile = Join-Path $resultDirectory 'target.json'
$context = (kubectl config current-context).Trim()
if ($LASTEXITCODE -ne 0) { throw 'Could not read the current Kubernetes context.' }
if ($context -ne $expectedContext) {
    throw "Refusing to generate traffic: expected Kubernetes context '$expectedContext', got '$context'."
}

$namespace = kubectl get namespace restaurant-dev --ignore-not-found
if ($LASTEXITCODE -ne 0 -or -not $namespace) {
    throw 'The local restaurant-dev namespace is not available.'
}

try {
    $readiness = Invoke-WebRequest -Uri 'http://127.0.0.1:7401/api/health/ready' -TimeoutSec 5 -UseBasicParsing
    $readinessStatus = [int]$readiness.StatusCode
}
catch {
    if ($_.Exception.Response -and $_.Exception.Response.StatusCode) {
        $readinessStatus = [int]$_.Exception.Response.StatusCode
    }
    elseif ($_.Exception -is [System.Net.WebException]) {
        $readinessStatus = 0
    }
    else {
        throw
    }
}

if ($Phase -eq 'outage' -and $readinessStatus -ne 503) {
    throw "Expected local backend readiness HTTP 503 during the MongoDB outage; got $readinessStatus."
}
if ($Phase -ne 'outage' -and $readinessStatus -ne 200) {
    throw "Local backend readiness returned HTTP $readinessStatus; expected 200."
}

New-Item -ItemType Directory -Force -Path $resultDirectory | Out-Null
$targetSelection = $null
if ($Phase -ne 'baseline') {
    if (-not (Test-Path -LiteralPath $targetFile)) {
        throw "The baseline target selection is missing: $targetFile"
    }
    $targetSelection = Get-Content -LiteralPath $targetFile -Raw | ConvertFrom-Json
    if (-not $targetSelection.restaurantId -or -not $targetSelection.date) {
        throw 'The baseline target selection is invalid.'
    }
}

$resultFile = "/results/$Phase.json"
$hostResultFile = Join-Path $resultDirectory "$Phase.json"
if (Test-Path -LiteralPath $hostResultFile) {
    [System.IO.File]::Delete($hostResultFile)
}
$dockerMount = "type=bind,source=$resultDirectory,target=/results"
$image = 'grafana/k6@sha256:7964002c5c013ec7ad84182b028fca2666dcb8baba2c5c19b3e5e4f0f412d019'

$dockerArguments = @(
    'run', '--rm', '--platform', 'linux/amd64',
    '--mount', $dockerMount,
    '--volume', "$repositoryRoot\scripts\reliability-load.js:/work/reliability-load.js:ro",
    '--workdir', '/work'
)
if ($targetSelection) {
    $dockerArguments += @(
        '-e', "TARGET_RESTAURANT_ID=$($targetSelection.restaurantId)",
        '-e', "TARGET_BOOKING_DATE=$($targetSelection.date)"
    )
}
$dockerArguments += @(
    $image, 'run',
    '-e', "LOAD_PHASE=$Phase",
    '-e', 'TARGET_URL=http://host.docker.internal:7401/api',
    '-e', "RESULT_PATH=$resultFile",
    '/work/reliability-load.js'
)

$previousErrorActionPreference = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
$PSNativeCommandUseErrorActionPreference = $false
try {
    $output = & docker @dockerArguments 2>&1
    $dockerExitCode = $LASTEXITCODE
}
finally {
    $ErrorActionPreference = $previousErrorActionPreference
}
$targetJson = $null
foreach ($line in $output) {
    $text = "$line"
    if ($text -match 'RELIABILITY_TARGET_JSON=(\{[^\r\n]*\})') {
        $targetJson = $Matches[1].Replace('\"', '"')
    }
    else {
        Write-Host $text
    }
}

if (-not (Test-Path -LiteralPath $hostResultFile)) {
    throw "The $Phase reliability load test did not produce its summary (docker exit code $dockerExitCode)."
}

$summary = Get-Content -LiteralPath $hostResultFile -Raw | ConvertFrom-Json
if ($Phase -eq 'baseline') {
    if (-not $targetJson) {
        throw 'The baseline did not report its selected restaurant and date.'
    }
    $targetSelection = $targetJson | ConvertFrom-Json
    $targetJson = $targetSelection | ConvertTo-Json -Compress
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($targetFile, $targetJson, $utf8NoBom)
}
else {
    if (-not $targetJson) {
        throw "The $Phase run did not report its selected restaurant and date."
    }
    $reportedTarget = $targetJson | ConvertFrom-Json
    if ($reportedTarget.restaurantId -ne $targetSelection.restaurantId -or $reportedTarget.date -ne $targetSelection.date) {
        throw "The $Phase run selected a different target from the baseline."
    }
}

$summary.phase = $Phase
$summary.targetSelection = $targetSelection
$summary | Add-Member -NotePropertyName k6Image -NotePropertyValue $image -Force
$summaryJson = $summary | ConvertTo-Json -Depth 10
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($hostResultFile, $summaryJson, $utf8NoBom)

if ($Phase -eq 'outage') {
    if ($summary.results.businessSuccessRate -ge 0.99 -or $summary.results.requestFailureRate -le 0) {
        throw 'The outage run did not record the expected service failures.'
    }
    if ($dockerExitCode -eq 0) {
        Write-Warning 'The outage profile returned exit code 0 despite observed failed requests; inspect the saved thresholds.'
    }
} else {
    if ($summary.results.iterations -lt 180 -or $summary.results.droppedIterations -ne 0) {
        throw "The $Phase run did not complete the target workload without dropped iterations."
    }
    if ($dockerExitCode -ne 0) {
        throw "The $Phase reliability load test failed with Docker exit code $dockerExitCode."
    }
}

Write-Host "Sanitized summary: $hostResultFile"
