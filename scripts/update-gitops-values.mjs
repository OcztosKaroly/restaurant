import { readFile, writeFile } from 'node:fs/promises';

const [valuesPath] = process.argv.slice(2);
const releaseTag = process.env.RELEASE_TAG;
const backendDigest = process.env.BACKEND_DIGEST;
const frontendDigest = process.env.FRONTEND_DIGEST;

if (!valuesPath || !/^v\d+\.\d+\.\d+$/.test(releaseTag ?? '')) {
  throw new Error('A values path and a SemVer RELEASE_TAG are required.');
}

for (const [name, digest] of [
  ['BACKEND_DIGEST', backendDigest],
  ['FRONTEND_DIGEST', frontendDigest],
]) {
  if (!/^sha256:[a-f0-9]{64}$/.test(digest ?? '')) {
    throw new Error(`${name} must be a SHA-256 digest.`);
  }
}

let values = await readFile(valuesPath, 'utf8');
const lineEnding = values.includes('\r\n') ? '\r\n' : '\n';
const lines = values.split(/\r?\n/);

function replaceImageValues(imageName, digest) {
  const imagesStart = lines.indexOf('images:');
  const imagesEnd = lines.findIndex(
    (line, index) => index > imagesStart && /^\S/.test(line),
  );
  if (imagesStart === -1) {
    throw new Error('The values file does not contain an images section.');
  }

  const blockStarts = lines.reduce(
    (matches, line, index) => (
      index > imagesStart &&
      (imagesEnd === -1 || index < imagesEnd) &&
      line === `  ${imageName}:`
        ? [...matches, index]
        : matches
    ),
    [],
  );
  if (blockStarts.length !== 1) {
    throw new Error(`Expected exactly one ${imageName} image block, found ${blockStarts.length}.`);
  }

  const start = blockStarts[0];
  const end = lines.findIndex(
    (line, index) => index > start && /^  [a-zA-Z][\w-]*:$/.test(line),
  );
  const blockEnd = end === -1 ? lines.length : end;
  const tagLines = [];
  const digestLines = [];

  for (let index = start; index < blockEnd; index += 1) {
    if (/^    tag: v\d+\.\d+\.\d+$/.test(lines[index])) {
      tagLines.push(index);
    }
    if (/^    digest: sha256:[a-f0-9]{64}$/.test(lines[index])) {
      digestLines.push(index);
    }
  }

  if (tagLines.length !== 1 || digestLines.length !== 1) {
    throw new Error(`Expected one tag and digest in the ${imageName} image block.`);
  }

  lines[tagLines[0]] = `    tag: ${releaseTag}`;
  lines[digestLines[0]] = `    digest: ${digest}`;
}

replaceImageValues('backend', backendDigest);
replaceImageValues('frontend', frontendDigest);

await writeFile(valuesPath, lines.join(lineEnding), 'utf8');
