import { readFile, writeFile } from 'node:fs/promises';

const [inputPath, outputPath] = process.argv.slice(2);

if (!inputPath || !outputPath) {
  console.error(
    'Usage: node scripts/sanitize-security-report.mjs <input> <output>',
  );
  process.exitCode = 1;
  process.exit();
}

const secretFields = [
  'RuleID',
  'Category',
  'Severity',
  'Title',
  'StartLine',
  'EndLine',
  'Offset',
];

function sanitize(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitize(item));
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  const result = {};
  for (const [childKey, childValue] of Object.entries(value)) {
    if (childKey === 'Secrets' && Array.isArray(childValue)) {
      result[childKey] = childValue.map((secret) => {
        if (secret === null || typeof secret !== 'object') {
          return {};
        }

        return Object.fromEntries(
          secretFields
            .filter((field) => Object.prototype.hasOwnProperty.call(secret, field))
            .map((field) => [field, secret[field]]),
        );
      });
    } else {
      result[childKey] = sanitize(childValue);
    }
  }

  return result;
}

const report = JSON.parse(await readFile(inputPath, 'utf8'));
await writeFile(
  outputPath,
  `${JSON.stringify(sanitize(report), null, 2)}\n`,
  'utf8',
);
