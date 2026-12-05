[CmdletBinding()]
param(
    [ValidateRange(60, 300)]
    [int]$TimeoutSeconds = 180
)

$ErrorActionPreference = 'Stop'
$repositoryRoot = Split-Path -Parent $PSScriptRoot
$expectedContext = 'kind-restaurant-dev'
$namespace = 'restaurant-dev'
$backupDirectory = Join-Path $repositoryRoot '.local\reliability-backups'
$evidenceDirectory = Join-Path $repositoryRoot 'docs\projectdocuments\09-reliability-and-recovery\evidence'
$uploadVerifier = Join-Path $PSScriptRoot 'verify-restored-uploads.mjs'
$recoveryTool = Join-Path $PSScriptRoot 'recovery-drill.mjs'
$runId = [Guid]::NewGuid().ToString('N').Substring(0, 10)
$scratchDatabase = "restaurant_recovery_$runId"
$markerCollection = "recovery_drill_marker_$runId"
$temporaryPod = "restaurant-recovery-check-$runId"
$mongoRemoteArchive = "/tmp/recovery-$runId.archive.gz"
$mongoRemoteScript = "/tmp/recovery-$runId.js"
$mongoLocalScript = Join-Path $backupDirectory "recovery-$runId.js"
$uploadsRemoteArchive = "/tmp/recovery-uploads-$runId.tar.gz"
$uploadsArchiveName = "restaurant-uploads-$runId.tar.gz"
$uploadsArchivePath = Join-Path $backupDirectory $uploadsArchiveName
$temporaryPodManifest = Join-Path $backupDirectory "recovery-pod-$runId.yaml"
$portForwardOutput = Join-Path $backupDirectory "port-forward-$runId.out.log"
$portForwardError = Join-Path $backupDirectory "port-forward-$runId.err.log"
$portForwardProcess = $null
$uploadsBackupStartedAt = $null
$uploadsBackupCompletedAt = $null
$podCreated = $false
$scratchRestoreAttempted = $false
$markerAttempted = $false
$failure = $null
$cleanupErrors = [System.Collections.Generic.List[string]]::new()

function Invoke-Kubectl {
    param([string[]]$Arguments)

    $previousErrorActionPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $output = & kubectl @Arguments 2>&1
        $exitCode = $LASTEXITCODE
    }
    finally {
        $ErrorActionPreference = $previousErrorActionPreference
    }
    if ($exitCode -ne 0) {
        $details = ($output | ForEach-Object { $_.ToString() }) -join [Environment]::NewLine
        throw "kubectl $($Arguments -join ' ') failed with exit code $exitCode. $details"
    }

    return (($output | ForEach-Object { $_.ToString() }) -join [Environment]::NewLine).Trim()
}

function Invoke-MongoEval {
    param([string]$Script)

    $utf8WithoutBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($mongoLocalScript, $Script, $utf8WithoutBom)
    $mongoLocalScriptRelativePath = Get-RepositoryRelativePath -Path $mongoLocalScript
    Invoke-Kubectl -Arguments @(
        '-n', $namespace, 'cp',
        "./$mongoLocalScriptRelativePath",
        "$namespace/${mongoPod}:$mongoRemoteScript",
        '--container=mongo'
    ) | Out-Null
    $remoteCommand = 'mongosh --quiet --host 127.0.0.1 --port 27017 --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --file ' + "'$mongoRemoteScript'"
    return Invoke-Kubectl -Arguments @(
        'exec', '-n', $namespace, $mongoPod, '-c', 'mongo', '--', 'sh', '-c', $remoteCommand
    )
}

function Get-ReadyPodName {
    param(
        [string]$Label,
        [string]$Description
    )

    $pods = Invoke-Kubectl -Arguments @('get', 'pods', '-n', $namespace, '-l', $Label, '-o', 'json') |
        ConvertFrom-Json
    $readyPods = @($pods.items | Where-Object {
        $_.status.phase -eq 'Running' -and @($_.status.conditions | Where-Object {
            $_.type -eq 'Ready' -and $_.status -eq 'True'
        }).Count -gt 0
    })
    if ($readyPods.Count -ne 1) {
        throw "Expected one ready $Description pod; found $($readyPods.Count)."
    }

    return $readyPods[0].metadata.name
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
        return 0
    }
}

function Get-RepositoryRelativePath {
    param([string]$Path)

    return $Path.Substring($repositoryRoot.Length).TrimStart('\', '/').Replace('\', '/')
}

Push-Location $repositoryRoot
try {
    $context = (Invoke-Kubectl -Arguments @('config', 'current-context')).Trim()
    if ($context -ne $expectedContext) {
        throw "Refusing to run the restore drill outside '$expectedContext'; current context is '$context'."
    }

    $mongoPod = Get-ReadyPodName `
        -Label 'app.kubernetes.io/name=restaurant-mongo' `
        -Description 'MongoDB'
    $backendPod = Get-ReadyPodName `
        -Label 'app.kubernetes.io/name=restaurant-backend' `
        -Description 'backend'
    $mongoPvc = Invoke-Kubectl -Arguments @(
        'get', 'pvc', 'mongo-data-restaurant-mongo-0', '-n', $namespace, '-o', 'json'
    ) | ConvertFrom-Json
    $uploadsPvc = Invoke-Kubectl -Arguments @(
        'get', 'pvc', 'restaurant-backend-uploads', '-n', $namespace, '-o', 'json'
    ) | ConvertFrom-Json
    if ($mongoPvc.status.phase -ne 'Bound' -or $uploadsPvc.status.phase -ne 'Bound') {
        throw 'Both source PVCs must be Bound before the recovery drill.'
    }

    New-Item -ItemType Directory -Force -Path $backupDirectory | Out-Null
    New-Item -ItemType Directory -Force -Path $evidenceDirectory | Out-Null
    $backupStartedAt = [DateTimeOffset]::UtcNow
    $backupOutput = & node $recoveryTool backup 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "MongoDB backup failed: $($backupOutput -join [Environment]::NewLine)"
    }
    $backupArchive = Get-ChildItem -LiteralPath $backupDirectory -Filter 'restaurant-*.archive.gz' |
        Where-Object { $_.LastWriteTimeUtc -ge $backupStartedAt.UtcDateTime } |
        Sort-Object LastWriteTimeUtc -Descending |
        Select-Object -First 1
    if (-not $backupArchive) {
        throw 'The MongoDB backup command succeeded but did not create a new archive.'
    }
    $backupManifest = Get-Content -LiteralPath "$($backupArchive.FullName).manifest.json" -Raw |
        ConvertFrom-Json

    $verificationOutput = & node $recoveryTool verify $backupArchive.FullName 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "MongoDB restore verification failed: $($verificationOutput -join [Environment]::NewLine)"
    }
    $databaseVerification = Get-Content -LiteralPath "$($backupArchive.FullName).verification.json" -Raw |
        ConvertFrom-Json
    if (-not $databaseVerification.scratchDatabaseRemoved -or $databaseVerification.sourceDatabaseModified) {
        throw 'The non-destructive MongoDB restore verification did not meet its cleanup conditions.'
    }

    $uploadsBackupStartedAt = [DateTimeOffset]::UtcNow
    $uploadsRemoteCommand = "set -eu; tar -czf '$uploadsRemoteArchive' -C /usr/src/app/uploads .; test -s '$uploadsRemoteArchive'; find /usr/src/app/uploads -type f | wc -l"
    $sourceUploadCountOutput = Invoke-Kubectl -Arguments @(
        'exec', '-n', $namespace, $backendPod, '-c', 'backend', '--', 'sh', '-c', $uploadsRemoteCommand
    )
    $sourceUploadCount = [int](($sourceUploadCountOutput -split '\r?\n' | Where-Object {
        $_ -match '^\s*\d+\s*$'
    } | Select-Object -Last 1).Trim())
    if ($sourceUploadCount -lt 1) {
        throw 'The source uploads directory contains no files.'
    }

    $uploadsArchiveRelativePath = Get-RepositoryRelativePath -Path $uploadsArchivePath
    Invoke-Kubectl -Arguments @(
        '-n', $namespace, 'cp',
        "$namespace/${backendPod}:$uploadsRemoteArchive",
        "./$uploadsArchiveRelativePath",
        '--container=backend'
    ) | Out-Null
    $uploadsBackupCompletedAt = [DateTimeOffset]::UtcNow
    Invoke-Kubectl -Arguments @(
        '-n', $namespace, 'cp',
        "./$(Get-RepositoryRelativePath -Path $uploadVerifier)",
        "$namespace/${backendPod}:/tmp/verify-restored-uploads.mjs",
        '--container=backend'
    ) | Out-Null
    $sourceInventory = Invoke-Kubectl -Arguments @(
        'exec', '-n', $namespace, $backendPod, '-c', 'backend', '--',
        'node', '/tmp/verify-restored-uploads.mjs',
        '/usr/src/app/uploads', 'http://127.0.0.1:3000/uploads'
    ) | ConvertFrom-Json
    if ($sourceInventory.fileCount -ne $sourceUploadCount) {
        throw 'The upload inventory count differs from the source file count.'
    }

    $uploadFile = Get-Item -LiteralPath $uploadsArchivePath
    $uploadsArchiveSha256 = (Get-FileHash -LiteralPath $uploadsArchivePath -Algorithm SHA256).Hash.ToLowerInvariant()
    $incidentStartedAt = [DateTimeOffset]::UtcNow
    $markerAttempted = $true
    $markerDate = $incidentStartedAt.ToString('yyyy-MM-ddTHH:mm:ss.fffZ')
    $markerScript = @"
const source = db.getSiblingDB('restaurant');
const result = source.getCollection('$markerCollection').insertOne({
  _id: '$runId',
  createdAt: new Date('$markerDate')
});
if (!result.acknowledged) quit(1);
print(JSON.stringify({ markerWrittenAfterBackup: true }));
"@
    Invoke-MongoEval -Script $markerScript | Out-Null

    $scratchRestoreAttempted = $true
    $mongoArchiveRelativePath = Get-RepositoryRelativePath -Path $backupArchive.FullName
    Invoke-Kubectl -Arguments @(
        '-n', $namespace, 'cp',
        "./$mongoArchiveRelativePath",
        "$namespace/${mongoPod}:$mongoRemoteArchive",
        '--container=mongo'
    ) | Out-Null
    $restoreCommand = 'mongorestore --host 127.0.0.1 --port 27017 --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --archive='
    $restoreCommand += "$mongoRemoteArchive --gzip --nsFrom=restaurant.* --nsTo=$scratchDatabase.*"
    Invoke-Kubectl -Arguments @(
        'exec', '-n', $namespace, $mongoPod, '-c', 'mongo', '--', 'sh', '-c', $restoreCommand
    ) | Out-Null

    $markerCheckScript = @"
const source = db.getSiblingDB('restaurant');
const restored = db.getSiblingDB('$scratchDatabase');
const markerExists = source.getCollection('$markerCollection').countDocuments({ _id: '$runId' }) === 1;
const restoredMarkerExists = restored.getCollection('$markerCollection').countDocuments({ _id: '$runId' }) === 1;
const result = { markerPresentInSource: markerExists, markerAbsentFromRestore: !restoredMarkerExists };
print(JSON.stringify(result));
if (!result.markerPresentInSource || !result.markerAbsentFromRestore) quit(1);
"@
    $rpoMarker = Invoke-MongoEval -Script $markerCheckScript | ConvertFrom-Json

    $podManifest = @'
apiVersion: v1
kind: Pod
metadata:
  name: __POD_NAME__
  namespace: restaurant-dev
  labels:
    app.kubernetes.io/name: restaurant-recovery-check
spec:
  restartPolicy: Never
  securityContext:
    fsGroup: 1000
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: backend
      image: restaurant-backend:recovery-check
      imagePullPolicy: IfNotPresent
      securityContext:
        allowPrivilegeEscalation: false
        capabilities:
          drop:
            - ALL
        runAsNonRoot: true
        runAsGroup: 1000
        runAsUser: 1000
      ports:
        - name: http
          containerPort: 3000
        - name: metrics
          containerPort: 9464
      env:
        - name: PORT
          value: "3000"
        - name: METRICS_PORT
          value: "9464"
        - name: MONGO_INITDB_ROOT_USERNAME
          valueFrom:
            secretKeyRef:
              name: restaurant-runtime-secrets
              key: MONGO_INITDB_ROOT_USERNAME
        - name: MONGO_INITDB_ROOT_PASSWORD
          valueFrom:
            secretKeyRef:
              name: restaurant-runtime-secrets
              key: MONGO_INITDB_ROOT_PASSWORD
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: restaurant-runtime-secrets
              key: JWT_SECRET
        - name: REFRESH_TOKEN_PEPPER
          valueFrom:
            secretKeyRef:
              name: restaurant-runtime-secrets
              key: REFRESH_TOKEN_PEPPER
        - name: MONGO_URI
          value: "mongodb://$(MONGO_INITDB_ROOT_USERNAME):$(MONGO_INITDB_ROOT_PASSWORD)@restaurant-mongo:27017/__SCRATCH_DATABASE__?authSource=admin"
      envFrom:
        - configMapRef:
            name: restaurant-backend-config
      readinessProbe:
        httpGet:
          path: /api/health/ready
          port: http
        initialDelaySeconds: 5
        periodSeconds: 3
        timeoutSeconds: 3
        failureThreshold: 10
      volumeMounts:
        - name: backend-uploads
          mountPath: /usr/src/app/uploads
  volumes:
    - name: backend-uploads
      emptyDir: {}
'@
    $podManifest = $podManifest.Replace('__POD_NAME__', $temporaryPod)
    $podManifest = $podManifest.Replace('__SCRATCH_DATABASE__', $scratchDatabase)
    Set-Content -LiteralPath $temporaryPodManifest -Value $podManifest -Encoding utf8
    Invoke-Kubectl -Arguments @('apply', '-f', $temporaryPodManifest) | Out-Null
    $podCreated = $true
    Invoke-Kubectl -Arguments @(
        'wait', '--for=condition=Ready', "pod/$temporaryPod", '-n', $namespace,
        "--timeout=$($TimeoutSeconds)s"
    ) | Out-Null

    Invoke-Kubectl -Arguments @(
        '-n', $namespace, 'cp',
        "./$uploadsArchiveRelativePath",
        "$namespace/${temporaryPod}:/tmp/restored-uploads.tar.gz",
        '--container=backend'
    ) | Out-Null
    Invoke-Kubectl -Arguments @(
        'exec', '-n', $namespace, $temporaryPod, '-c', 'backend', '--',
        'tar', '-xzf', '/tmp/restored-uploads.tar.gz', '-C', '/usr/src/app/uploads'
    ) | Out-Null
    Invoke-Kubectl -Arguments @(
        '-n', $namespace, 'cp',
        "./$(Get-RepositoryRelativePath -Path $uploadVerifier)",
        "$namespace/${temporaryPod}:/tmp/verify-restored-uploads.mjs",
        '--container=backend'
    ) | Out-Null
    $restoredUploadInventory = Invoke-Kubectl -Arguments @(
        'exec', '-n', $namespace, $temporaryPod, '-c', 'backend', '--',
        'node', '/tmp/verify-restored-uploads.mjs',
        '/usr/src/app/uploads', 'http://127.0.0.1:3000/uploads'
    ) | ConvertFrom-Json
    if ($restoredUploadInventory.fileCount -ne $sourceInventory.fileCount -or
        $restoredUploadInventory.totalBytes -ne $sourceInventory.totalBytes -or
        $restoredUploadInventory.contentSha256 -ne $sourceInventory.contentSha256) {
        throw 'Restored upload content does not match the source inventory.'
    }

    $listener = [System.Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
    $listener.Start()
    $localPort = $listener.LocalEndpoint.Port
    $listener.Stop()
    $kubectlPath = (Get-Command kubectl).Source
    $portForwardProcess = Start-Process -FilePath $kubectlPath -ArgumentList @(
        'port-forward', '-n', $namespace, "pod/$temporaryPod",
        "${localPort}:3000", '--address=127.0.0.1'
    ) -PassThru -NoNewWindow -RedirectStandardOutput $portForwardOutput -RedirectStandardError $portForwardError

    $readinessUrl = "http://127.0.0.1:$localPort/api/health/ready"
    $deadline = [DateTimeOffset]::UtcNow.AddSeconds($TimeoutSeconds)
    while ((Get-HttpStatusCode -Uri $readinessUrl) -ne 200) {
        if ([DateTimeOffset]::UtcNow -ge $deadline) {
            throw 'The restored application did not become ready through the local port-forward.'
        }
        if ($portForwardProcess.HasExited) {
            throw 'The local port-forward exited before the restored application became ready.'
        }
        Start-Sleep -Seconds 2
    }

    $previousBaseUrl = $env:SYSTEM_TEST_BASE_URL
    $previousTimezone = $env:TZ
    try {
        $env:SYSTEM_TEST_BASE_URL = "http://127.0.0.1:$localPort/api"
        $env:TZ = 'Europe/Budapest'
        Push-Location (Join-Path $repositoryRoot 'server')
        try {
            $systemTestOutput = & node --test --test-concurrency=1 `
                --test-name-pattern 'rejects a reservation that exceeds the real slot capacity' `
                test/system/additional-flows.system.test.js 2>&1
            $systemTestExitCode = $LASTEXITCODE
        }
        finally {
            Pop-Location
        }
    }
    finally {
        $env:SYSTEM_TEST_BASE_URL = $previousBaseUrl
        $env:TZ = $previousTimezone
    }
    if ($systemTestExitCode -ne 0) {
        throw "The restored-app capacity system test failed: $($systemTestOutput -join [Environment]::NewLine)"
    }

    $recoveryCompletedAt = [DateTimeOffset]::UtcNow
    $rtoSeconds = [Math]::Round(($recoveryCompletedAt - $incidentStartedAt).TotalSeconds, 3)
    $mongoSnapshotStartedAt = [DateTimeOffset]::Parse($backupManifest.createdAt)
    $effectiveSnapshotStartedAt = $mongoSnapshotStartedAt
    if ($uploadsBackupStartedAt -lt $effectiveSnapshotStartedAt) {
        $effectiveSnapshotStartedAt = $uploadsBackupStartedAt
    }
    $rpoWindowSeconds = [Math]::Round(
        ($incidentStartedAt - $effectiveSnapshotStartedAt).TotalSeconds,
        3
    )
}
catch {
    $failure = $_
}
finally {
    if ($portForwardProcess -and -not $portForwardProcess.HasExited) {
        try {
            Stop-Process -Id $portForwardProcess.Id -Force -ErrorAction Stop
        }
        catch {
            $cleanupErrors.Add("Could not stop port-forward PID $($portForwardProcess.Id): $($_.Exception.Message)")
        }
    }
    if ($podCreated) {
        try {
            Invoke-Kubectl -Arguments @(
                'delete', 'pod', $temporaryPod, '-n', $namespace, '--wait=true', '--timeout=60s'
            ) | Out-Null
        }
        catch {
            $cleanupErrors.Add("Could not delete temporary backend pod: $($_.Exception.Message)")
        }
    }
    if ($scratchRestoreAttempted -and $mongoPod) {
        try {
            $dropScratchScript = @"
const result = db.getSiblingDB('$scratchDatabase').dropDatabase();
if (result.ok !== 1) quit(1);
print(JSON.stringify({ scratchDatabaseRemoved: true }));
"@
            Invoke-MongoEval -Script $dropScratchScript | Out-Null
        }
        catch {
            $cleanupErrors.Add("Could not drop scratch database $scratchDatabase`: $($_.Exception.Message)")
        }
    }
    if ($markerAttempted -and $mongoPod) {
        try {
            $dropMarkerScript = @"
const source = db.getSiblingDB('restaurant');
const markerCollection = source.getCollection('$markerCollection');
if (source.getCollectionNames().includes('$markerCollection') && !markerCollection.drop()) quit(1);
print(JSON.stringify({ sourceMarkerRemoved: true }));
"@
            Invoke-MongoEval -Script $dropMarkerScript | Out-Null
        }
        catch {
            $cleanupErrors.Add("Could not remove temporary source marker: $($_.Exception.Message)")
        }
    }
    if ($mongoPod) {
        try {
            Invoke-Kubectl -Arguments @(
                'exec', '-n', $namespace, $mongoPod, '-c', 'mongo', '--',
                'rm', '-f', '--', $mongoRemoteArchive, $mongoRemoteScript
            ) | Out-Null
        }
        catch {
            $cleanupErrors.Add("Could not remove temporary MongoDB script: $($_.Exception.Message)")
        }
    }
    if ($backendPod) {
        try {
            Invoke-Kubectl -Arguments @(
                'exec', '-n', $namespace, $backendPod, '-c', 'backend', '--',
                'sh', '-c', "rm -f -- '$uploadsRemoteArchive' /tmp/verify-restored-uploads.mjs"
            ) | Out-Null
        }
        catch {
            $cleanupErrors.Add("Could not remove backend temporary files: $($_.Exception.Message)")
        }
    }
    foreach ($temporaryFile in @($temporaryPodManifest, $portForwardOutput, $portForwardError, $mongoLocalScript)) {
        if (Test-Path -LiteralPath $temporaryFile) {
            Remove-Item -LiteralPath $temporaryFile -Force
        }
    }
}

if ($failure) {
    $message = $failure.Exception.Message
    if ($cleanupErrors.Count -gt 0) {
        $message += "`nCleanup errors: " + ($cleanupErrors -join '; ')
    }
    throw $message
}
if ($cleanupErrors.Count -gt 0) {
    throw "Recovery drill cleanup failed: $($cleanupErrors -join '; ')"
}

$evidencePath = Join-Path $evidenceDirectory "$($recoveryCompletedAt.UtcDateTime.ToString('yyyy-MM-ddTHH-mm-ssZ'))-backup-restore-drill.json"
$evidence = [ordered]@{
    recordedAt = $recoveryCompletedAt.ToString('o')
    scope = 'Local isolated restore; source MongoDB data and both source PVCs were retained.'
    environment = [ordered]@{
        kubernetesContext = $expectedContext
        namespace = $namespace
        recoveryBackendImage = 'restaurant-backend:recovery-check'
        mongoPvcRetained = $true
        uploadsPvcRetained = $true
    }
    backup = [ordered]@{
        mongoArchive = (Get-RepositoryRelativePath -Path $backupArchive.FullName)
        mongoSha256 = $backupManifest.sha256
        mongoSnapshotStartedAt = $backupManifest.createdAt
        mongoCompletedAt = $backupManifest.completedAt
        uploadArchive = (Get-RepositoryRelativePath -Path $uploadsArchivePath)
        uploadsSnapshotStartedAt = $uploadsBackupStartedAt.ToString('o')
        uploadsSnapshotCompletedAt = $uploadsBackupCompletedAt.ToString('o')
        uploadArchiveBytes = $uploadFile.Length
        uploadArchiveSha256 = $uploadsArchiveSha256
        uploadInventory = $sourceInventory
        mongoRestoreVerification = $databaseVerification
    }
    rpo = [ordered]@{
        targetSeconds = 86400
        backupAgeAtSimulatedLossSeconds = $rpoWindowSeconds
        snapshotBasis = 'Older capture start between the MongoDB dump and uploads archive.'
        postBackupMarkerPresentInSource = [bool]$rpoMarker.markerPresentInSource
        postBackupMarkerAbsentFromRestore = [bool]$rpoMarker.markerAbsentFromRestore
        passed = ($rpoWindowSeconds -le 86400 -and $rpoMarker.markerAbsentFromRestore)
    }
    recovery = [ordered]@{
        startedAt = $incidentStartedAt.ToString('o')
        completedAt = $recoveryCompletedAt.ToString('o')
        rtoSeconds = $rtoSeconds
        targetSeconds = 900
        applicationReadinessHttpStatus = 200
        capacitySystemTestPassed = $true
        restoredUploadInventory = $restoredUploadInventory
        passed = ($rtoSeconds -le 900)
    }
    cleanup = [ordered]@{
        temporaryBackendPodRemoved = $true
        scratchDatabaseRemoved = $true
        temporarySourceMarkerRemoved = $true
        sourceApplicationDataPreserved = $true
    }
}
$evidenceJson = ConvertTo-Json -InputObject $evidence -Depth 10
$utf8WithoutBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($evidencePath, $evidenceJson + [Environment]::NewLine, $utf8WithoutBom)
Write-Output $evidenceJson
Write-Output "Evidence: $evidencePath"

if (-not $evidence.recovery.passed) {
    throw "Backup-based RTO of $rtoSeconds seconds exceeded the 900-second target."
}
if (-not $evidence.rpo.passed) {
    throw 'The backup-based RPO evidence did not meet the 24-hour target.'
}
