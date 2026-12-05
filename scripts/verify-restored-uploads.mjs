import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

async function collectFiles(directory, relativeDirectory = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const relativePath = path.join(relativeDirectory, entry.name);
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collectFiles(absolutePath, relativePath));
    } else if (entry.isFile()) {
      files.push({ absolutePath, relativePath });
    } else {
      throw new Error(`Unsupported non-file upload entry: ${relativePath}`);
    }
  }

  return files;
}

async function verifyUploads(directoryArgument, staticUrlArgument) {
  if (!directoryArgument || !staticUrlArgument) {
    throw new Error(
      'Usage: node scripts/verify-restored-uploads.mjs <uploads-directory> <static-upload-url>'
    );
  }

  const uploadsDirectory = path.resolve(directoryArgument);
  const staticUrl = new URL(`${staticUrlArgument.replace(/\/+$/, '')}/`);
  if (!['http:', 'https:'].includes(staticUrl.protocol)) {
    throw new Error('The static upload URL must use HTTP or HTTPS.');
  }

  const files = (await collectFiles(uploadsDirectory))
    .sort((left, right) => left.relativePath.localeCompare(right.relativePath));
  if (files.length === 0) {
    throw new Error('The restored uploads directory contains no files.');
  }

  const contentHash = createHash('sha256');
  let totalBytes = 0;
  for (const file of files) {
    const contents = await readFile(file.absolutePath);
    const relativePath = file.relativePath.split(path.sep).join('/');
    const encodedPath = relativePath.split('/').map(encodeURIComponent).join('/');
    const response = await fetch(new URL(encodedPath, staticUrl));
    if (!response.ok) {
      throw new Error(`Static upload request failed with HTTP ${response.status}.`);
    }

    const servedContents = Buffer.from(await response.arrayBuffer());
    if (!servedContents.equals(contents)) {
      throw new Error('The application returned upload content that differs from the restored file.');
    }

    contentHash.update(relativePath);
    contentHash.update('\0');
    contentHash.update(contents);
    contentHash.update('\0');
    totalBytes += contents.length;
  }

  return {
    fileCount: files.length,
    totalBytes,
    contentSha256: contentHash.digest('hex'),
    servedFilesVerified: files.length,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  verifyUploads(process.argv[2], process.argv[3])
    .then(result => console.log(JSON.stringify(result, null, 2)))
    .catch(error => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    });
}
