import { readFile, writeFile } from 'node:fs/promises';

const required = [
  'INPUT_PATH',
  'OUTPUT_PATH',
  'FRONTEND_REGISTRY_REFERENCE',
  'FRONTEND_REGISTRY_DIGEST',
  'BACKEND_REGISTRY_REFERENCE',
  'BACKEND_REGISTRY_DIGEST',
  'GITHUB_RELEASE_TAG',
  'SECURITY_EVIDENCE_ARTIFACT',
];

for (const name of required) {
  if (!process.env[name]) {
    console.error(`Missing required environment variable: ${name}`);
    process.exitCode = 1;
  }
}

if (process.exitCode) {
  process.exit();
}

function requireDigest(value, name) {
  if (!/^sha256:[a-f0-9]{64}$/.test(value)) {
    throw new Error(`${name} must be a SHA-256 digest`);
  }

  return value;
}

const manifest = JSON.parse(await readFile(process.env.INPUT_PATH, 'utf8'));

if (manifest.release?.status !== 'candidate') {
  throw new Error('Only a candidate release manifest can be published');
}

if (!manifest.artifacts?.frontend || !manifest.artifacts?.backend) {
  throw new Error('Candidate release manifest is missing frontend or backend artifacts');
}

manifest.release = {
  ...manifest.release,
  status: 'published',
  publishedToGhcr: true,
  githubReleaseTag: process.env.GITHUB_RELEASE_TAG,
  publishedAt: new Date().toISOString(),
};

manifest.artifacts.frontend.registry = {
  reference: process.env.FRONTEND_REGISTRY_REFERENCE,
  digest: requireDigest(
    process.env.FRONTEND_REGISTRY_DIGEST,
    'FRONTEND_REGISTRY_DIGEST',
  ),
};

manifest.artifacts.backend.registry = {
  reference: process.env.BACKEND_REGISTRY_REFERENCE,
  digest: requireDigest(
    process.env.BACKEND_REGISTRY_DIGEST,
    'BACKEND_REGISTRY_DIGEST',
  ),
};

manifest.security = {
  ...manifest.security,
  status: 'passed',
  evidenceArtifact: process.env.SECURITY_EVIDENCE_ARTIFACT,
  reports: [
    {
      file: 'frontend-image-scan.json',
      imageReference: `${process.env.FRONTEND_REGISTRY_REFERENCE}@${process.env.FRONTEND_REGISTRY_DIGEST}`,
      imageDigest: process.env.FRONTEND_REGISTRY_DIGEST,
    },
    {
      file: 'backend-image-scan.json',
      imageReference: `${process.env.BACKEND_REGISTRY_REFERENCE}@${process.env.BACKEND_REGISTRY_DIGEST}`,
      imageDigest: process.env.BACKEND_REGISTRY_DIGEST,
    },
  ],
  publicEvidence: [
    'release-gate.json',
    'frontend-sbom.cdx.json',
    'backend-sbom.cdx.json',
  ],
};

await writeFile(
  process.env.OUTPUT_PATH,
  `${JSON.stringify(manifest, null, 2)}\n`,
  'utf8',
);
