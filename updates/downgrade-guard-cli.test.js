import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { gitRepository } from '../test-support/git-repository.js';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('./downgrade-guard-cli.js', import.meta.url));

function lockWith(version) {
  return JSON.stringify({ packages: { '': { dependencies: { astro: '^7.4.0' } }, 'node_modules/astro': { version } } });
}

function guard(folder, changedFiles, baseRef = 'main') {
  return spawnSync(process.execPath, [CLI], {
    cwd: folder,
    encoding: 'utf8',
    env: { ...process.env, BASE_REF: baseRef, CHANGED_FILES: changedFiles.join('\n') },
  });
}

test('an update that lowers a direct dependency fails naming it and both versions', (context) => {
  const { folder, commit, branch } = gitRepository(context);
  commit({ 'package-lock.json': lockWith('7.4.7') });
  branch();
  commit({ 'package-lock.json': lockWith('7.4.5') });

  const run = guard(folder, ['package-lock.json']);

  assert.equal(run.status, 1);
  assert.match(run.stdout, /::error file=package-lock\.json::astro moved from 7\.4\.7 to 7\.4\.5/);
});

test('an update that only raises versions passes, whatever else it changes', (context) => {
  const { folder, commit, branch } = gitRepository(context);
  commit({ 'package.json': '{}', 'package-lock.json': lockWith('7.4.5') });
  branch();
  commit({ 'package.json': '{"private":true}', 'package-lock.json': lockWith('7.4.7') });

  const run = guard(folder, ['package.json', 'package-lock.json']);

  assert.equal(run.status, 0);
  assert.match(run.stdout, /No direct dependency moved to an older version/);
});

test('a lock file the base branch does not have passes', (context) => {
  const { folder, commit, branch } = gitRepository(context);
  commit({ 'README.md': 'project' });
  branch();
  commit({ 'site/package-lock.json': lockWith('7.4.5') });

  const run = guard(folder, ['site/package-lock.json']);

  assert.equal(run.status, 0);
});

test('a lock file the pull request deletes passes', (context) => {
  const { folder, commit, branch } = gitRepository(context);
  commit({ 'README.md': 'project', 'site/package-lock.json': lockWith('7.4.7') });
  branch();
  rmSync(join(folder, 'site'), { recursive: true });
  commit({});

  const run = guard(folder, ['site/package-lock.json']);

  assert.equal(run.status, 0);
});

test('a base branch that does not exist fails rather than passing unchecked', (context) => {
  const { folder, commit, branch } = gitRepository(context);
  commit({ 'package-lock.json': lockWith('7.4.7') });
  branch();
  commit({ 'package-lock.json': lockWith('7.4.5') });

  const run = guard(folder, ['package-lock.json'], 'origin/main');

  assert.equal(run.status, 1);
  assert.match(run.stdout, /::error::No base branch origin\/main to compare with/);
});
