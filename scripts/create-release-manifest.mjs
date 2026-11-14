import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const required = [
  'RELEASE_ID',
  'SOURCE_COMMIT',
  'REPOSITORY',
  'WORKFLOW_RUN_ID',
  'WORKFLOW_URL',
  'EVENT_NAME',
  'FRONTEND_IMAGE',
  'FRONTEND_IMAGE_ID',
  'FRONTEND_ARCHIVE_SHA256',
  'BACKEND_IMAGE',
  'BACKEND_IMAGE_ID',
  'BACKEND_ARCHIVE_SHA256',
  'OUTPUT_PATH',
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

const manifest = {
  schemaVersion: 1,
  release: {
    id: process.env.RELEASE_ID,
    status: 'candidate',
    publishedToGhcr: false,
  },
  source: {
    repository: process.env.REPOSITORY,
    commit: process.env.SOURCE_COMMIT,
  },
  workflow: {
    runId: process.env.WORKFLOW_RUN_ID,
    url: process.env.WORKFLOW_URL,
    event: process.env.EVENT_NAME,
  },
  artifacts: {
    frontend: {
      imageReference: process.env.FRONTEND_IMAGE,
      imageId: process.env.FRONTEND_IMAGE_ID,
      archive: 'frontend-image.tar',
      archiveSha256: process.env.FRONTEND_ARCHIVE_SHA256,
    },
    backend: {
      imageReference: process.env.BACKEND_IMAGE,
      imageId: process.env.BACKEND_IMAGE_ID,
      archive: 'backend-image.tar',
      archiveSha256: process.env.BACKEND_ARCHIVE_SHA256,
    },
  },
  security: {
    status: 'pending',
    reports: [],
  },
};

await mkdir(dirname(process.env.OUTPUT_PATH), { recursive: true });
await writeFile(
  process.env.OUTPUT_PATH,
  `${JSON.stringify(manifest, null, 2)}\n`,
  'utf8',
);
