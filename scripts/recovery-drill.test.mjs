import assert from 'node:assert/strict';
import { test } from 'node:test';
import path from 'node:path';
import {
  assertBackupArchivePath,
  assertFreshBackup,
  assertSafeContext,
  BACKUP_DIRECTORY,
  compareCollectionCounts,
} from './recovery-drill.mjs';

test('only accepts the local development Kubernetes context', () => {
  assert.doesNotThrow(() => assertSafeContext('kind-restaurant-dev'));
  assert.throws(() => assertSafeContext('kind-restaurant-prod'), /expected "kind-restaurant-dev"/);
  assert.throws(() => assertSafeContext(''), /expected "kind-restaurant-dev"/);
});

test('only accepts backup archives directly under the Git-ignored local directory', () => {
  const archivePath = path.join(BACKUP_DIRECTORY, 'restaurant-test.archive.gz');
  assert.equal(assertBackupArchivePath(archivePath), archivePath);
  assert.throws(
    () => assertBackupArchivePath(path.join(BACKUP_DIRECTORY, 'nested', 'restaurant.archive.gz')),
    /direct children/
  );
  assert.throws(
    () => assertBackupArchivePath(path.resolve(BACKUP_DIRECTORY, '..', 'outside.archive.gz')),
    /direct children/
  );
  assert.throws(
    () => assertBackupArchivePath(path.join(BACKUP_DIRECTORY, 'restaurant.archive')),
    /direct children/
  );
});

test('enforces a fresh backup for the documented 24-hour RPO', () => {
  const now = Date.parse('2026-12-05T12:00:00.000Z');
  assert.equal(assertFreshBackup('2026-12-05T11:00:00.000Z', now), 3_600_000);
  assert.throws(
    () => assertFreshBackup('2026-12-04T11:59:59.999Z', now),
    /24-hour RPO/
  );
  assert.throws(() => assertFreshBackup('not-a-date', now), /invalid createdAt/);
  assert.throws(
    () => assertFreshBackup('2026-12-05T12:01:00.000Z', now),
    /24-hour RPO/
  );
});

test('compares restored collection names and document counts', () => {
  assert.deepEqual(
    compareCollectionCounts({ reservations: 2, restaurants: 1 }, { restaurants: 1, reservations: 2 }),
    { collectionCount: 2, documentCount: 3 }
  );
  assert.throws(
    () => compareCollectionCounts({ reservations: 2 }, { reservations: 1 }),
    /do not match/
  );
  assert.throws(() => compareCollectionCounts({}, {}), /no collections/);
  assert.throws(
    () => compareCollectionCounts({ reservations: -1 }, { reservations: -1 }),
    /invalid entry/
  );
});
