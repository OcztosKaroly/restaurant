$ErrorActionPreference = 'Stop'

function Assert-MinimumVersion {
    param(
        [string]$Name,
        [string]$Actual,
        [version]$Minimum
    )

    $parsed = [version]$Actual
    if ($parsed -lt $Minimum) {
        throw "$Name $Minimum or newer is required; found $Actual."
    }
}

function Get-CommandOutput {
    param(
        [string]$Name,
        [string[]]$Arguments
    )

    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        throw "$Name is required but was not found on PATH."
    }

    $output = & $Name @Arguments 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to query the $Name version."
    }

    return ($output -join "`n")
}

$dockerVersion = Get-CommandOutput 'docker' @('version', '--format', '{{.Client.Version}}')
$kindVersion = Get-CommandOutput 'kind' @('version')
$kubectlVersion = Get-CommandOutput 'kubectl' @('version', '--client=true', '--output=yaml')
$helmVersion = Get-CommandOutput 'helm' @('version', '--short')

$dockerVersion = ($dockerVersion | Select-Object -First 1).Trim()
$kindVersion = [regex]::Match($kindVersion, 'v(?<version>\d+\.\d+\.\d+)').Groups['version'].Value
$kubectlVersion = [regex]::Match($kubectlVersion, 'gitVersion:\s*v?(?<version>\d+\.\d+\.\d+)').Groups['version'].Value
$helmVersion = [regex]::Match($helmVersion, 'v(?<version>\d+\.\d+\.\d+)').Groups['version'].Value

if (-not $kindVersion -or -not $kubectlVersion -or -not $helmVersion) {
    throw 'Could not parse one or more Kubernetes tool versions.'
}

Assert-MinimumVersion 'Docker' $dockerVersion ([version]'24.0.0')
Assert-MinimumVersion 'kind' $kindVersion ([version]'0.20.0')
Assert-MinimumVersion 'kubectl' $kubectlVersion ([version]'1.28.0')
Assert-MinimumVersion 'Helm' $helmVersion ([version]'3.14.0')

Write-Host "Prerequisites OK: Docker $dockerVersion, kind $kindVersion, kubectl $kubectlVersion, Helm $helmVersion."
