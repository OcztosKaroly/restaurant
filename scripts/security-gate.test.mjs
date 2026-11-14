import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

const gateScript = join(import.meta.dirname, 'security-gate.mjs');

function runGate(directory, report) {
  const reportPath = join(directory, 'scan.json');
  const outputPath = join(directory, 'gate.json');

  return writeFile(reportPath, `${JSON.stringify(report)}\n`, 'utf8').then(() => {
    const result = spawnSync(process.execPath, [gateScript, reportPath], {
      env: {
        ...process.env,
        GATE_OUTPUT: outputPath,
        BLOCKING_SEVERITIES: 'HIGH,CRITICAL',
        ARTIFACT_REFERENCE: 'ghcr.io/example/restaurant-backend:v1.0.1',
        ARTIFACT_DIGEST: `sha256:${'a'.repeat(64)}`,
        ARTIFACTS_JSON: JSON.stringify([
          {
            reference: 'ghcr.io/example/restaurant-backend:v1.0.1',
            digest: `sha256:${'a'.repeat(64)}`,
          },
        ]),
        SOURCE_COMMIT: '0123456789abcdef0123456789abcdef01234567',
        WORKFLOW_RUN_ID: '123456789',
        SCANNER_VERSION: '0.76.2',
      },
      encoding: 'utf8',
    });

    return { outputPath, result };
  });
}

test('security gate blocks a high-severity finding', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'restaurant-security-gate-'));

  try {
    const { outputPath, result } = await runGate(directory, {
      SchemaVersion: 2,
      ArtifactName: 'backend-image',
      ArtifactType: 'container_image',
      Results: [
        {
          Vulnerabilities: [
            {
              VulnerabilityID: 'CVE-2099-0001',
              Severity: 'HIGH',
            },
          ],
        },
      ],
    });
    const gate = JSON.parse(await readFile(outputPath, 'utf8'));

    assert.notEqual(result.status, 0);
    assert.equal(gate.status, 'block');
    assert.equal(gate.blockingFindings[0].id, 'CVE-2099-0001');
    assert.equal(gate.artifact.digest, `sha256:${'a'.repeat(64)}`);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('security gate passes a clean report', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'restaurant-security-gate-'));

  try {
    const { outputPath, result } = await runGate(directory, {
      SchemaVersion: 2,
      ArtifactName: 'clean-image',
      ArtifactType: 'container_image',
      Results: [{ Target: 'clean-image', Vulnerabilities: [] }],
    });
    const gate = JSON.parse(await readFile(outputPath, 'utf8'));

    assert.equal(result.status, 0);
    assert.equal(gate.status, 'pass');
    assert.equal(gate.artifact.reference, 'ghcr.io/example/restaurant-backend:v1.0.1');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('security gate passes an empty Trivy filesystem report without Results', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'restaurant-security-gate-'));

  try {
    const { outputPath, result } = await runGate(directory, {
      SchemaVersion: 2,
      ArtifactName: 'docs/archiv',
      ArtifactType: 'filesystem',
    });
    const gate = JSON.parse(await readFile(outputPath, 'utf8'));

    assert.equal(result.status, 0);
    assert.equal(gate.status, 'pass');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('security gate rejects a valid JSON document that is not a Trivy report', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'restaurant-security-gate-'));

  try {
    const { result } = await runGate(directory, { status: 'pass' });

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /valid Trivy JSON report/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
