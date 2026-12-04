# Starts or stops the local-only dev port-forwards for Grafana, Prometheus and
# the raw backend metrics. Usage: .\metrics-port-forward.ps1 start|stop
param(
    [Parameter(Mandatory = $true, Position = 0)]
    [ValidateSet('start', 'stop')]
    [string]$Action
)

$ErrorActionPreference = 'Stop'

$namespace = 'restaurant-dev'
$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$stateDirectory = Join-Path $repositoryRoot 'tmp'
$stateFile = Join-Path $stateDirectory 'metrics-port-forwards.pid'

function Stop-MetricsPortForwards {
    if (-not (Test-Path $stateFile)) { return }
    foreach ($line in Get-Content $stateFile) {
        $processId = 0
        if (-not [int]::TryParse($line.Trim(), [ref]$processId)) { continue }
        $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
        if ($process -and $process.ProcessName -eq 'kubectl') {
            Stop-Process -Id $processId -Force
        }
    }
    Remove-Item $stateFile -Force
}

function Start-MetricsPortForward {
    param([string]$Service, [string]$Mapping, [string]$Url)

    $process = Start-Process -FilePath 'kubectl' `
        -ArgumentList @('-n', $namespace, 'port-forward', '--address', '127.0.0.1', "service/$Service", $Mapping) `
        -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput (Join-Path $stateDirectory "$Service-port-forward.log") `
        -RedirectStandardError (Join-Path $stateDirectory "$Service-port-forward.err.log")
    Add-Content -Path $stateFile -Value $process.Id

    $deadline = (Get-Date).AddSeconds(30)
    while ((Get-Date) -lt $deadline) {
        $process.Refresh()
        if ($process.HasExited) {
            throw "Port-forward for $Service exited with code $($process.ExitCode). See tmp\$Service-port-forward.err.log."
        }
        try {
            Invoke-WebRequest -Uri $Url -TimeoutSec 2 -UseBasicParsing | Out-Null
            Write-Host "Ready: $Url"
            return
        } catch {
            Start-Sleep -Seconds 1
        }
    }
    throw "Timed out waiting for $Service at $Url."
}

if ($Action -eq 'stop') {
    Stop-MetricsPortForwards
    return
}

New-Item -ItemType Directory -Path $stateDirectory -Force | Out-Null
Stop-MetricsPortForwards
try {
    Start-MetricsPortForward 'restaurant-grafana' '3000:3000' 'http://127.0.0.1:3000/api/health'
    Start-MetricsPortForward 'restaurant-prometheus' '9090:9090' 'http://127.0.0.1:9090/-/ready'
    Start-MetricsPortForward 'restaurant-backend-metrics' '9464:9464' 'http://127.0.0.1:9464/metrics'
} catch {
    Stop-MetricsPortForwards
    throw
}

Write-Host 'Grafana: http://127.0.0.1:3000'
Write-Host 'Prometheus: http://127.0.0.1:9090/graph'
Write-Host 'Prometheus targets: http://127.0.0.1:9090/targets'
Write-Host 'Raw backend metrics: http://127.0.0.1:9464/metrics'
Write-Host 'The port-forwards run in the background. Stop them with .\stop.ps1 --dev or .\cleanup.ps1 --dev.'
