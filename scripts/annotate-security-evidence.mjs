import { readFile, writeFile } from 'node:fs/promises';

const required = [
  'INPUT_PATH',
  'OUTPUT_PATH',
  'IMAGE_REFERENCE',
  'IMAGE_DIGEST',
  'SOURCE_COMMIT',
  'WORKFLOW_RUN_ID',
  'SCANNER_VERSION',
  'REPORT_TYPE',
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

if (!/^sha256:[a-f0-9]{64}$/.test(process.env.IMAGE_DIGEST)) {
  throw new Error('IMAGE_DIGEST must be a SHA-256 digest');
}

const evidence = {
  imageReference: process.env.IMAGE_REFERENCE,
  imageDigest: process.env.IMAGE_DIGEST,
  sourceCommit: process.env.SOURCE_COMMIT,
  workflowRunId: process.env.WORKFLOW_RUN_ID,
  scannerVersion: process.env.SCANNER_VERSION,
  reportType: process.env.REPORT_TYPE,
};

const document = JSON.parse(await readFile(process.env.INPUT_PATH, 'utf8'));

if (process.env.REPORT_TYPE === 'sbom') {
  document.metadata ??= {};
  document.metadata.properties ??= [];
  document.metadata.properties = [
    ...document.metadata.properties.filter(
      ({ name }) => !name.startsWith('restaurant.'),
    ),
    { name: 'restaurant.image.reference', value: evidence.imageReference },
    { name: 'restaurant.image.digest', value: evidence.imageDigest },
    { name: 'restaurant.source.commit', value: evidence.sourceCommit },
    { name: 'restaurant.workflow.run_id', value: evidence.workflowRunId },
    { name: 'restaurant.scanner.version', value: evidence.scannerVersion },
  ];
} else if (process.env.REPORT_TYPE === 'scan') {
  document.restaurantEvidence = evidence;
} else {
  throw new Error(`Unsupported REPORT_TYPE: ${process.env.REPORT_TYPE}`);
}

await writeFile(
  process.env.OUTPUT_PATH,
  `${JSON.stringify(document, null, 2)}\n`,
  'utf8',
);
