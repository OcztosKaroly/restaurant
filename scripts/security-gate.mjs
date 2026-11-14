import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';

const reportPaths = process.argv.slice(2);
const outputPath = process.env.GATE_OUTPUT ?? 'security-gate.json';
const blockingSeverities = new Set(
  (process.env.BLOCKING_SEVERITIES ?? 'HIGH,CRITICAL')
    .split(',')
    .map((severity) => severity.trim().toUpperCase())
    .filter(Boolean),
);

if (reportPaths.length === 0) {
  console.error('At least one Trivy report is required.');
  process.exitCode = 1;
  process.exit();
}

const findings = [];

function requireTrivyReport(value, reportName) {
  const hasTrivyMetadata =
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    value.SchemaVersion === 2 &&
    typeof value.ArtifactName === 'string' &&
    typeof value.ArtifactType === 'string';
  const hasValidResults =
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    (value.Results === undefined || Array.isArray(value.Results));

  if (
    !hasTrivyMetadata ||
    !hasValidResults
  ) {
    throw new Error(
      `${reportName} is not a valid Trivy JSON report: Trivy metadata is required and Results must be an array when present.`,
    );
  }
}

function collectFindings(value, reportName) {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectFindings(item, reportName);
    }
    return;
  }

  if (value === null || typeof value !== 'object') {
    return;
  }

  if (Array.isArray(value.Vulnerabilities)) {
    for (const vulnerability of value.Vulnerabilities) {
      const severity = String(vulnerability.Severity ?? 'UNKNOWN').toUpperCase();
      if (blockingSeverities.has(severity)) {
        findings.push({
          type: 'vulnerability',
          report: reportName,
          id: vulnerability.VulnerabilityID ?? 'unknown',
          severity,
        });
      }
    }
  }

  if (Array.isArray(value.Secrets)) {
    for (const secret of value.Secrets) {
      findings.push({
        type: 'secret',
        report: reportName,
        id: secret.RuleID ?? 'unknown',
        severity: String(secret.Severity ?? 'UNKNOWN').toUpperCase(),
      });
    }
  }

  for (const [key, child] of Object.entries(value)) {
    if (key !== 'Vulnerabilities' && key !== 'Secrets') {
      collectFindings(child, reportName);
    }
  }
}

for (const reportPath of reportPaths) {
  const report = JSON.parse(await readFile(reportPath, 'utf8'));
  requireTrivyReport(report, basename(reportPath));
  collectFindings(report, basename(reportPath));
}

const result = {
  schemaVersion: 1,
  status: findings.length === 0 ? 'pass' : 'block',
  policy: {
    blockingSeverities: [...blockingSeverities],
    allSecretFindingsBlock: true,
  },
  reports: reportPaths.map((reportPath) => basename(reportPath)),
  blockingFindings: findings,
  artifact: process.env.ARTIFACT_REFERENCE
    ? {
        reference: process.env.ARTIFACT_REFERENCE,
        digest: process.env.ARTIFACT_DIGEST ?? null,
      }
    : null,
  artifacts: process.env.ARTIFACTS_JSON
    ? JSON.parse(process.env.ARTIFACTS_JSON)
    : [],
  provenance: {
    sourceCommit: process.env.SOURCE_COMMIT ?? null,
    workflowRunId: process.env.WORKFLOW_RUN_ID ?? null,
    scannerVersion: process.env.SCANNER_VERSION ?? null,
  },
};

await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');

if (findings.length > 0) {
  console.error(`Security gate blocked: ${findings.length} finding(s).`);
  process.exitCode = 1;
} else {
  console.log('Security gate passed: no blocking findings.');
}
