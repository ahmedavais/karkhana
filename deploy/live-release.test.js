import assert from 'node:assert/strict';
import { test } from 'node:test';
import { liveRelease } from './live-release.js';

const SITE = 1;
const FORK = 2;

function release({ id = 10, run = 100, branch = 'main', from = SITE, expired = false, createdAt = '2026-12-30T19:00:00Z' } = {}) {
  return {
    id, expired, created_at: createdAt,
    workflow_run: { id: run, head_branch: branch, repository_id: SITE, head_repository_id: from },
  };
}

test('the newest release from main is the live one, whatever order they come in', () => {
  const older = release({ id: 10, run: 100, createdAt: '2026-12-28T09:00:00Z' });
  const newer = release({ id: 11, run: 101, createdAt: '2026-12-30T09:00:00Z' });

  assert.deepEqual(liveRelease([older, newer]), { artifact: 11, run: 101 });
  assert.deepEqual(liveRelease([newer, older]), { artifact: 11, run: 101 });
});

test('an expired release is not used', () => {
  assert.equal(liveRelease([release({ expired: true })]), undefined);
});

test('a release from another branch is not used', () => {
  assert.equal(liveRelease([release({ branch: 'change' })]), undefined);
});

test("a release from a fork is not used, even from the fork's own main", () => {
  assert.equal(liveRelease([release({ from: FORK })]), undefined);
});

test('a site that never kept a release has none', () => {
  assert.equal(liveRelease([]), undefined);
});
