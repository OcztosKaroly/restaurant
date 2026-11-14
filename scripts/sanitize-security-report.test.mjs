import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

const script = join(import.meta.dirname, 'sanitize-security-report.mjs');

test('security report sanitizer removes secret match and code context', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'restaurant-security-report-'));
  const inputPath = join(directory, 'input.json');
  const outputPath = join(directory, 'output.json');

  try {
    await writeFile(
      inputPath,
      `${JSON.stringify({
        Results: [
          {
            Secrets: [
              {
                RuleID: 'test-secret',
                Severity: 'CRITICAL',
                Title: 'Test secret',
                StartLine: 3,
                Match: 'secret-value',
                Code: { Lines: [{ Content: 'secret-value' }] },
              },
            ],
          },
        ],
      })}\n`,
      'utf8',
    );

    const result = spawnSync(process.execPath, [script, inputPath, outputPath], {
      encoding: 'utf8',
    });
    const sanitized = JSON.parse(await readFile(outputPath, 'utf8'));
    const secret = sanitized.Results[0].Secrets[0];

    assert.equal(result.status, 0);
    assert.equal(secret.RuleID, 'test-secret');
    assert.equal(secret.Severity, 'CRITICAL');
    assert.equal('Match' in secret, false);
    assert.equal('Code' in secret, false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
