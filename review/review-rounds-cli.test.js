import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('./review-rounds-cli.js', import.meta.url));
const BOT = 'github-actions[bot]';

function repository(context) {
  const folder = mkdtempSync(join(tmpdir(), 'review-rounds-'));
  context.after(() => rmSync(folder, { recursive: true, force: true }));
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null' };
  const git = (...args) => execFileSync('git', args, { cwd: folder, env, encoding: 'utf8' }).trim();
  git('init', '--quiet', '--initial-branch=main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  const commit = (path, content) => {
    writeFileSync(join(folder, path), content);
    git('add', '.');
    git('commit', '--quiet', '--message', path);
    return git('rev-parse', 'HEAD');
  };
  return { folder, git, commit };
}

function rounds(folder, summaries) {
  const comments = summaries.map((body) => ({ user: { login: BOT }, body }));
  writeFileSync(join(folder, 'comments.json'), JSON.stringify(comments));
  writeFileSync(join(folder, 'output'), '');
  const diffFile = join(folder, 'since-previous-round.diff');
  const run = spawnSync(process.execPath, [CLI], {
    cwd: folder,
    encoding: 'utf8',
    env: {
      ...process.env,
      COMMENTS_FILE: join(folder, 'comments.json'),
      PASS: 'Adversarial review',
      BOT,
      DIFF_FILE: diffFile,
      GITHUB_OUTPUT: join(folder, 'output'),
    },
  });
  return { ...run, output: readFileSync(join(folder, 'output'), 'utf8'), diffFile };
}

test('round one writes no diff', (context) => {
  const { folder, commit } = repository(context);
  commit('a.js', 'one');

  const run = rounds(folder, []);

  assert.equal(run.output, 'round=1\n');
  assert.equal(existsSync(run.diffFile), false);
});

test('round three writes the diff since the head the previous round reviewed', (context) => {
  const { folder, commit } = repository(context);
  commit('a.js', 'one');
  const reviewed = commit('b.js', 'two');
  commit('c.js', 'three');

  const run = rounds(folder, ['Adversarial review: 1 finding.', `Adversarial review: No findings.\n\nReviewed ${reviewed}`]);

  assert.equal(run.output, `round=3\ndiff=${run.diffFile}\n`);
  const diff = readFileSync(run.diffFile, 'utf8');
  assert.match(diff, /c\.js/);
  assert.doesNotMatch(diff, /b\.js/);
});

test('round two reviews the whole pull request, so it writes no diff', (context) => {
  const { folder, commit } = repository(context);
  const reviewed = commit('a.js', 'one');
  commit('b.js', 'two');

  const run = rounds(folder, [`Adversarial review: No findings.\n\nReviewed ${reviewed}`]);

  assert.equal(run.output, 'round=2\n');
});

test('a reviewed head missing from the history, as after a force push, falls back to the whole pull request', (context) => {
  const { folder, commit } = repository(context);
  commit('a.js', 'one');

  const run = rounds(folder, ['Adversarial review: 1 finding.', `Adversarial review: 1 finding.\n\nReviewed ${'f'.repeat(40)}`]);

  assert.equal(run.output, 'round=3\n');
  assert.equal(existsSync(run.diffFile), false);
});
