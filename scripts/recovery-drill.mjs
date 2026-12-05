import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BACKUP_DIRECTORY = path.join(projectRoot, '.local', 'reliability-backups');
const expectedContext = 'kind-restaurant-dev';
const namespace = 'restaurant-dev';
const sourceDatabase = 'restaurant';
const maximumBackupAgeMs = 24 * 60 * 60 * 1000;

export function assertSafeContext(context) {
  if (context !== expectedContext) {
    throw new Error(
      `Refusing to access Kubernetes context "${context || '(none)'}"; expected "${expectedContext}".`
    );
  }
}

export function assertBackupArchivePath(archivePath) {
  const resolvedPath = path.resolve(archivePath);
  const relativePath = path.relative(BACKUP_DIRECTORY, resolvedPath);

  if (
    !relativePath
    || relativePath.startsWith('..')
    || path.isAbsolute(relativePath)
    || path.dirname(relativePath) !== '.'
    || !relativePath.endsWith('.archive.gz')
  ) {
    throw new Error(
      `Backup archives must be direct children of ${path.relative(projectRoot, BACKUP_DIRECTORY)} `
      + 'and end with .archive.gz.'
    );
  }

  return resolvedPath;
}

export function assertFreshBackup(createdAt, now = Date.now()) {
  const createdAtMs = Date.parse(createdAt);
  if (!Number.isFinite(createdAtMs)) {
    throw new Error('Backup manifest has an invalid createdAt timestamp.');
  }

  const ageMs = now - createdAtMs;
  if (ageMs < 0 || ageMs > maximumBackupAgeMs) {
    throw new Error('Backup is not fresh enough for the local 24-hour RPO target.');
  }

  return ageMs;
}

function normalizeCollectionCounts(counts, label) {
  if (!counts || typeof counts !== 'object' || Array.isArray(counts)) {
    throw new Error(`${label} collection counts are missing or invalid.`);
  }

  const entries = Object.entries(counts).sort(([left], [right]) => left.localeCompare(right));
  if (entries.length === 0) {
    throw new Error(`${label} database contains no collections to verify.`);
  }

  for (const [collectionName, count] of entries) {
    if (!collectionName || !Number.isSafeInteger(count) || count < 0) {
      throw new Error(`${label} collection counts contain an invalid entry.`);
    }
  }

  return Object.fromEntries(entries);
}

export function compareCollectionCounts(sourceCounts, restoredCounts) {
  const source = normalizeCollectionCounts(sourceCounts, 'Source');
  const restored = normalizeCollectionCounts(restoredCounts, 'Restored');

  if (JSON.stringify(source) !== JSON.stringify(restored)) {
    throw new Error(
      `Restored collection counts do not match the source. `
      + `Source: ${JSON.stringify(source)}; restored: ${JSON.stringify(restored)}.`
    );
  }

  return {
    collectionCount: Object.keys(source).length,
    documentCount: Object.values(source).reduce((total, count) => total + count, 0),
  };
}

function runKubectl(args) {
  return execFileSync('kubectl', args, {
    cwd: projectRoot,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function execInMongoPod(podName, script) {
  return runKubectl([
    '-n', namespace,
    'exec', podName,
    '--container=mongo',
    '--',
    'sh', '-c', script,
  ]);
}

function getReadyMongoPod() {
  const context = runKubectl(['config', 'current-context']).trim();
  assertSafeContext(context);

  const pods = JSON.parse(runKubectl([
    '-n', namespace,
    'get', 'pods',
    '-l', 'app.kubernetes.io/name=restaurant-mongo',
    '-o', 'json',
  ]));
  const readyPods = pods.items.filter(pod => (
    pod.status?.phase === 'Running'
    && pod.status.conditions?.some(condition => (
      condition.type === 'Ready' && condition.status === 'True'
    ))
  ));

  if (readyPods.length !== 1) {
    throw new Error(`Expected exactly one ready MongoDB pod in ${namespace}; found ${readyPods.length}.`);
  }

  return {
    name: readyPods[0].metadata.name,
    image: readyPods[0].spec.containers.find(container => container.name === 'mongo')?.image ?? 'unknown',
  };
}

function getMongoToolVersions(podName) {
  const versions = {};
  for (const tool of ['mongodump', 'mongorestore', 'mongosh']) {
    versions[tool] = execInMongoPod(podName, `command -v ${tool} >/dev/null && ${tool} --version`).trim();
    if (!versions[tool]) {
      throw new Error(`Could not determine ${tool} version in the MongoDB pod.`);
    }
  }
  return versions;
}

function kubectlCopyToLocal(podName, remotePath, localPath) {
  const relativePath = `./${path.relative(projectRoot, localPath).split(path.sep).join('/')}`;
  runKubectl([
    '-n', namespace,
    'cp',
    `${namespace}/${podName}:${remotePath}`,
    relativePath,
    '--container=mongo',
  ]);
}

function kubectlCopyToPod(podName, localPath, remotePath) {
  const relativePath = `./${path.relative(projectRoot, localPath).split(path.sep).join('/')}`;
  runKubectl([
    '-n', namespace,
    'cp',
    relativePath,
    `${namespace}/${podName}:${remotePath}`,
    '--container=mongo',
  ]);
}

function removeRemoteFile(podName, remotePath) {
  execInMongoPod(podName, `rm -f -- '${remotePath}'`);
}

async function hashFile(filePath) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(filePath)) {
    hash.update(chunk);
  }
  return hash.digest('hex');
}

function shellMongoCommand(command) {
  return [
    'set -eu',
    ': "${MONGO_INITDB_ROOT_USERNAME:?MongoDB username secret is missing}"',
    ': "${MONGO_INITDB_ROOT_PASSWORD:?MongoDB password secret is missing}"',
    command,
  ].join('; ');
}

function remoteMongoEval(podName, script) {
  const encodedScript = Buffer.from(script).toString('base64');
  const command = shellMongoCommand(
    'mongosh --quiet --host 127.0.0.1 --port 27017 '
    + '--username "$MONGO_INITDB_ROOT_USERNAME" '
    + '--password "$MONGO_INITDB_ROOT_PASSWORD" '
    + '--authenticationDatabase admin '
    + `--eval "$(printf '%s' '${encodedScript}' | base64 -d)"`
  );
  return execInMongoPod(podName, command).trim();
}

function parseLastJsonLine(output, label) {
  const jsonLine = output.split(/\r?\n/).map(line => line.trim()).filter(Boolean).at(-1);
  if (!jsonLine) {
    throw new Error(`${label} returned no JSON result.`);
  }

  try {
    return JSON.parse(jsonLine);
  } catch (error) {
    throw new Error(`${label} returned invalid JSON: ${jsonLine}`, { cause: error });
  }
}

function getCollectionCounts(podName, databaseNames) {
  const databaseList = JSON.stringify(databaseNames);
  const script = [
    `const databaseNames = ${databaseList};`,
    'const counts = {};',
    'for (const name of databaseNames) {',
    '  const database = db.getSiblingDB(name);',
    '  const collections = database.getCollectionNames()',
    '    .filter(collection => !collection.startsWith("system."))',
    '    .sort();',
    '  counts[name] = {};',
    '  for (const collection of collections) {',
    '    counts[name][collection] = database.getCollection(collection).countDocuments({});',
    '  }',
    '}',
    'print(JSON.stringify(counts));',
  ].join('\n');

  return parseLastJsonLine(remoteMongoEval(podName, script), 'MongoDB collection count check');
}

function dropScratchDatabase(podName, databaseName) {
  const script = [
    `const result = db.getSiblingDB(${JSON.stringify(databaseName)}).dropDatabase();`,
    'if (result.ok !== 1) quit(1);',
    'print(JSON.stringify(result));',
  ].join('\n');
  parseLastJsonLine(remoteMongoEval(podName, script), 'Scratch database cleanup');
}

function readManifest(archivePath) {
  const manifestPath = `${archivePath}.manifest.json`;
  if (!existsSync(manifestPath)) {
    throw new Error(`Backup manifest not found: ${path.relative(projectRoot, manifestPath)}.`);
  }

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (
    manifest.formatVersion !== 1
    || manifest.context !== expectedContext
    || manifest.namespace !== namespace
    || manifest.database !== sourceDatabase
    || typeof manifest.sha256 !== 'string'
  ) {
    throw new Error('Backup manifest does not describe a supported local restaurant-dev archive.');
  }

  return manifest;
}

async function createBackup() {
  const pod = getReadyMongoPod();
  const toolVersions = getMongoToolVersions(pod.name);
  mkdirSync(BACKUP_DIRECTORY, { recursive: true });

  const createdAt = new Date();
  const stamp = createdAt.toISOString().replace(/[:.]/g, '-');
  const archivePath = path.join(BACKUP_DIRECTORY, `restaurant-${stamp}.archive.gz`);
  const partialPath = `${archivePath}.partial`;
  const manifestPath = `${archivePath}.manifest.json`;
  const manifestPartialPath = `${manifestPath}.partial`;
  const remotePath = `/tmp/restaurant-recovery-${randomUUID().replace(/-/g, '')}.archive.gz`;

  if (existsSync(archivePath) || existsSync(manifestPath)) {
    throw new Error('A backup with this timestamp already exists; refusing to overwrite it.');
  }

  let operationFailed = false;
  try {
    const dumpCommand = shellMongoCommand(
      'mongodump --host 127.0.0.1 --port 27017 '
      + '--username "$MONGO_INITDB_ROOT_USERNAME" '
      + '--password "$MONGO_INITDB_ROOT_PASSWORD" '
      + `--authenticationDatabase admin --db ${sourceDatabase} `
      + `--archive='${remotePath}' --gzip `
      + `&& test -s '${remotePath}'`
    );
    execInMongoPod(pod.name, dumpCommand);
    kubectlCopyToLocal(pod.name, remotePath, partialPath);

    const fileInfo = statSync(partialPath);
    if (!fileInfo.isFile() || fileInfo.size === 0) {
      throw new Error('MongoDB dump produced an empty or invalid archive.');
    }

    const sha256 = await hashFile(partialPath);
    renameSync(partialPath, archivePath);
    const manifest = {
      formatVersion: 1,
      createdAt: createdAt.toISOString(),
      completedAt: new Date().toISOString(),
      context: expectedContext,
      namespace,
      database: sourceDatabase,
      mongoPodImage: pod.image,
      tools: toolVersions,
      archiveBytes: fileInfo.size,
      sha256,
    };
    writeFileSync(manifestPartialPath, `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' });
    renameSync(manifestPartialPath, manifestPath);

    console.log(JSON.stringify({
      archive: path.relative(projectRoot, archivePath),
      archiveBytes: fileInfo.size,
      sha256,
      createdAt: manifest.createdAt,
      rpoTargetHours: 24,
      warning: 'The archive contains local database data. It is Git-ignored; do not commit or share it.',
    }, null, 2));
  } catch (error) {
    operationFailed = true;
    throw error;
  } finally {
    try {
      removeRemoteFile(pod.name, remotePath);
    } catch (cleanupError) {
      if (operationFailed) {
        console.error(`Remote temporary archive cleanup failed: ${errorText(cleanupError)}`);
      } else {
        throw new Error(`Remote temporary archive cleanup failed: ${errorText(cleanupError)}`, {
          cause: cleanupError,
        });
      }
    }
    for (const partial of [partialPath, manifestPartialPath]) {
      if (existsSync(partial)) {
        const { unlinkSync } = await import('node:fs');
        unlinkSync(partial);
      }
    }
  }
}

async function verifyBackup(archiveArgument) {
  const archivePath = assertBackupArchivePath(archiveArgument);
  const manifest = readManifest(archivePath);
  const backupAgeMs = assertFreshBackup(manifest.createdAt);
  const actualHash = await hashFile(archivePath);
  if (actualHash !== manifest.sha256) {
    throw new Error('Backup SHA-256 does not match its manifest.');
  }

  const pod = getReadyMongoPod();
  getMongoToolVersions(pod.name);
  const archiveStat = statSync(archivePath);
  if (archiveStat.size !== manifest.archiveBytes) {
    throw new Error('Backup size does not match its manifest.');
  }

  const scratchDatabase = `restaurant_recovery_check_${Date.now().toString(36)}`;
  const remotePath = `/tmp/restaurant-recovery-${randomUUID().replace(/-/g, '')}.archive.gz`;
  const relativeArchive = path.relative(projectRoot, archivePath).split(path.sep).join('/');
  const restoreCommand = shellMongoCommand(
    'mongorestore --host 127.0.0.1 --port 27017 '
    + '--username "$MONGO_INITDB_ROOT_USERNAME" '
    + '--password "$MONGO_INITDB_ROOT_PASSWORD" '
    + '--authenticationDatabase admin '
    + `--archive='${remotePath}' --gzip `
    + `--nsFrom='${sourceDatabase}.*' --nsTo='${scratchDatabase}.*'`
  );

  let operationFailed = false;
  let databaseCreated = false;
  let scratchDatabaseRemoved = false;
  let verificationResult = null;
  const startedAt = process.hrtime.bigint();
  try {
    runKubectl([
      '-n', namespace,
      'cp',
      `./${relativeArchive}`,
      `${namespace}/${pod.name}:${remotePath}`,
      '--container=mongo',
    ]);
    databaseCreated = true;
    execInMongoPod(pod.name, restoreCommand);

    const snapshots = getCollectionCounts(pod.name, [sourceDatabase, scratchDatabase]);
    const counts = compareCollectionCounts(
      snapshots[sourceDatabase],
      snapshots[scratchDatabase]
    );
    const elapsedSeconds = Number(process.hrtime.bigint() - startedAt) / 1e9;
    verificationResult = {
      verifiedAt: new Date().toISOString(),
      archive: path.relative(projectRoot, archivePath),
      backupAgeHours: Number((backupAgeMs / 3_600_000).toFixed(2)),
      restoreAndVerifySeconds: Number(elapsedSeconds.toFixed(2)),
      rtoTargetMinutes: 15,
      scratchDatabase,
      ...counts,
      sourceDatabaseModified: false,
    };
  } catch (error) {
    operationFailed = true;
    throw error;
  } finally {
    const cleanupErrors = [];
    if (databaseCreated) {
      try {
        dropScratchDatabase(pod.name, scratchDatabase);
        databaseCreated = false;
        scratchDatabaseRemoved = true;
      } catch (cleanupError) {
        cleanupErrors.push(`Could not remove scratch database ${scratchDatabase}: ${errorText(cleanupError)}`);
      }
    }
    try {
      removeRemoteFile(pod.name, remotePath);
    } catch (cleanupError) {
      cleanupErrors.push(`Could not remove remote temporary archive: ${errorText(cleanupError)}`);
    }
    if (cleanupErrors.length > 0) {
      const cleanupMessage = cleanupErrors.join('\n');
      if (operationFailed) {
        console.error(cleanupMessage);
      } else {
        throw new Error(cleanupMessage);
      }
    }
  }

  verificationResult.scratchDatabaseRemoved = scratchDatabaseRemoved;
  console.log(JSON.stringify(verificationResult, null, 2));
  writeFileSync(
    `${archivePath}.verification.json`,
    `${JSON.stringify(verificationResult, null, 2)}\n`,
    { flag: 'w' }
  );
}

function errorText(error) {
  if (error && typeof error === 'object' && 'stderr' in error && error.stderr) {
    return String(error.stderr).trim();
  }
  return error instanceof Error ? error.message : String(error);
}

async function main() {
  const [command, archivePath] = process.argv.slice(2);
  if (command === 'backup' && archivePath === undefined) {
    await createBackup();
    return;
  }
  if (command === 'verify' && archivePath) {
    await verifyBackup(archivePath);
    return;
  }

  throw new Error(
    'Usage: node scripts/recovery-drill.mjs backup\n'
    + '   or: node scripts/recovery-drill.mjs verify .local/reliability-backups/<archive>.archive.gz'
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(errorText(error));
    process.exitCode = 1;
  });
}
