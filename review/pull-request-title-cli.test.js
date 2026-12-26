import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('./pull-request-title-cli.js', import.meta.url));

function check({ title, authorType = 'User' }) {
  return spawnSync(process.execPath, [CLI], {
    encoding: 'utf8',
    env: { ...process.env, PR_TITLE: title, PR_AUTHOR_TYPE: authorType },
  });
}

test('a title without a prefix fails with an error that lists the prefixes', () => {
  const run = check({ title: 'Share the Astro site pipeline' });

  assert.equal(run.status, 1);
  assert.match(run.stdout, /::error::The pull request title doesn't start with a commit prefix/);
  assert.match(run.stdout, /feat: new behavior/);
  assert.match(run.stdout, /ai-tooling: /);
});

test('a title with a prefix passes', () => {
  const run = check({ title: 'ci: Share the Astro site pipeline' });

  assert.equal(run.status, 0);
});

test("a bot's pull request passes without reading its title", () => {
  const run = check({ title: 'chore: Record the weekly words', authorType: 'Bot' });

  assert.equal(run.status, 0);
  assert.match(run.stdout, /opened by a bot/);
});
