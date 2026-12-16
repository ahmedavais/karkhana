import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('./commit-subjects-cli.js', import.meta.url));

function check(subjects) {
  return spawnSync(process.execPath, [CLI], { encoding: 'utf8', input: subjects });
}

test('subjects outside the list fail with an error naming each one', () => {
  const run = check('feat: Add a toy\nAdd a toy (#12)\n');

  assert.equal(run.status, 1);
  assert.match(run.stdout, /::error::.*one of: feat, fix/);
  assert.match(run.stdout, /Add a toy \(#12\)/);
});

test('subjects all on the list pass, counting each and skipping blank lines', () => {
  const run = check('feat: Add a toy\n\nfix: Mend the toy\n');

  assert.equal(run.status, 0);
  assert.match(run.stdout, /2 commit subjects checked/);
});

test('nothing on standard input fails', () => {
  const run = check('');

  assert.equal(run.status, 1);
  assert.match(run.stdout, /No commit subjects/);
});
