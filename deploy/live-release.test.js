import assert from 'node:assert/strict';
import { test } from 'node:test';
import { liveRelease } from './live-release.js';

const SITE = 1;
const FORK = 2;

function builtBy(run) {
  return { annotations: { 'workers/tag': `${run}` } };
}

function kept({ id = 10, run = 100, branch = 'main', from = SITE, expired = false } = {}) {
  return { id, expired, workflow_run: { id: run, head_branch: branch, repository_id: SITE, head_repository_id: from } };
}

test('the live release is the kept build of the run that Cloudflare says is live', () => {
  const live = kept({ id: 10, run: 100 });
  const newerThatNeverWentLive = kept({ id: 11, run: 101 });

  assert.deepEqual(liveRelease(builtBy(100), [newerThatNeverWentLive, live]), { artifact: 10, run: 100 });
});

test('a live version that no run tagged has no kept build', () => {
  assert.equal(liveRelease({ annotations: { 'workers/triggered_by': 'version_upload' } }, [kept()]), undefined);
  assert.equal(liveRelease({}, [kept()]), undefined);
});

test('a live version whose build was not kept has none, whatever else was', () => {
  assert.equal(liveRelease(builtBy(100), [kept({ run: 101 })]), undefined);
});

test('an expired build is not used', () => {
  assert.equal(liveRelease(builtBy(100), [kept({ expired: true })]), undefined);
});

test('a build from another branch is not used', () => {
  assert.equal(liveRelease(builtBy(100), [kept({ branch: 'change' })]), undefined);
});

test("a build from a fork is not used, even from the fork's own main", () => {
  assert.equal(liveRelease(builtBy(100), [kept({ from: FORK })]), undefined);
});
