import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('./pull-request-body-cli.js', import.meta.url));

function check({ body, authorType = 'User' }) {
  return spawnSync(process.execPath, [CLI], {
    encoding: 'utf8',
    env: { ...process.env, PR_BODY: body, PR_AUTHOR_TYPE: authorType },
  });
}

test('a body missing sections fails with an error naming each one', () => {
  const run = check({ body: '## Testing\n\nnpm test passes.\n' });

  assert.equal(run.status, 1);
  assert.match(run.stdout, /::error::The pull request body has no Risk section with text/);
  assert.match(run.stdout, /::error::The pull request body has no How to revert section with text/);
});

test('a complete body passes', () => {
  const run = check({ body: '## Testing\n\nok\n\n## Risk\n\nlow\n\n## How to revert\n\ngh pr revert\n' });

  assert.equal(run.status, 0);
});

test("a bot's pull request passes without reading its body", () => {
  const run = check({ body: '', authorType: 'Bot' });

  assert.equal(run.status, 0);
  assert.match(run.stdout, /opened by a bot/);
});
