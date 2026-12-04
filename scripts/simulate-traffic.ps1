[CmdletBinding()]
param(
    [ValidateRange(1, 1000)]
    [int]$Count = 25
)

$ErrorActionPreference = 'Stop'
$baseUrl = 'http://127.0.0.1:7400'

function Invoke-LocalApiRequest {
    param(
        [Parameter(Mandatory = $true)]
        [ValidateSet('GET', 'POST')]
        [string]$Method,
        [Parameter(Mandatory = $true)]
        [string]$Path
    )

    $request = @{
        Uri = "$baseUrl$Path"
        Method = $Method
        TimeoutSec = 10
        UseBasicParsing = $true
        ErrorAction = 'Stop'
    }
    if ($Method -eq 'POST') {
        $request.ContentType = 'application/json'
        $request.Body = '{"restaurantId":"invalid-simulation-id","startAt":"not-a-date","endAt":"not-a-date","partySize":0}'
    }

    try {
        $response = Invoke-WebRequest @request
        return [int]$response.StatusCode
    } catch {
        $httpResponse = $_.Exception.Response
        if ($null -eq $httpResponse) {
            throw
        }

        return [int]$httpResponse.StatusCode
    }
}

$readinessStatus = Invoke-LocalApiRequest -Method GET -Path '/api/health/ready'
if ($readinessStatus -ne 200) {
    throw "Local application readiness check returned HTTP $readinessStatus; expected 200."
}

for ($iteration = 1; $iteration -le $Count; $iteration++) {
    $catalogStatus = Invoke-LocalApiRequest -Method GET -Path '/api/restaurants?offset=0&limit=1'
    if ($catalogStatus -ne 200) {
        throw "Catalog request $iteration returned HTTP $catalogStatus; expected 200."
    }

    $reservationStatus = Invoke-LocalApiRequest -Method POST -Path '/api/reservations'
    if ($reservationStatus -ne 400) {
        throw "Invalid reservation request $iteration returned HTTP $reservationStatus; expected validation response 400."
    }

    if ($iteration -lt $Count) {
        Start-Sleep -Milliseconds 100
    }
}

Write-Host "Simulated traffic completed against $baseUrl."
Write-Host "$Count catalog requests returned HTTP 200; $Count invalid reservation attempts were rejected with HTTP 400 before persistence."
Write-Host 'Allow the Prometheus scrape and recording-rule intervals to update the dashboard.'
