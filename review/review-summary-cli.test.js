import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('./review-summary-cli.js', import.meta.url));

function check(context, comments) {
  const folder = mkdtempSync(join(tmpdir(), 'review-summary-'));
  context.after(() => rmSync(folder, { recursive: true, force: true }));
  const commentsFile = join(folder, 'comments.json');
  writeFileSync(commentsFile, JSON.stringify(comments));
  return spawnSync(process.execPath, [CLI], {
    encoding: 'utf8',
    env: {
      ...process.env,
      COMMENTS_FILE: commentsFile,
      PASS: 'Security review',
      SINCE: '2026-11-30T21:00:00Z',
      BOT: 'github-actions[bot]',
    },
  });
}

function githubComment(body, login = 'github-actions[bot]') {
  return { user: { login }, body, created_at: '2026-11-30T21:05:00Z' };
}

test('a pass with its verdict in the GitHub comments passes', (context) => {
  const run = check(context, [githubComment('Security review: No findings.')]);

  assert.equal(run.status, 0);
});

test('a pass without its verdict fails naming the pass', (context) => {
  const run = check(context, [githubComment('Adversarial review: No findings.')]);

  assert.equal(run.status, 1);
  assert.match(run.stdout, /::error::Security review posted no summary/);
});
