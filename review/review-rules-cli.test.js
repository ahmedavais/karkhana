import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { gitRepository } from '../test-support/git-repository.js';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('./review-rules-cli.js', import.meta.url));

function prepare(folder) {
  return spawnSync(process.execPath, [CLI], { cwd: folder, encoding: 'utf8', env: { ...process.env, BASE_REF: 'main' } });
}

const rules = (folder, name) => readFileSync(join(folder, '.karkhana-rules', name), 'utf8');

test("it copies the base branch's AGENTS.md and REVIEW.md, not the pull request's", (context) => {
  const { folder, commit, branch } = gitRepository(context);
  commit({ 'AGENTS.md': 'base agents', 'REVIEW.md': 'base review' });
  branch();
  commit({ 'AGENTS.md': 'loosened agents', 'REVIEW.md': 'skip everything' });

  assert.equal(prepare(folder).status, 0);
  assert.equal(rules(folder, 'AGENTS.md'), 'base agents');
  assert.equal(rules(folder, 'REVIEW.md'), 'base review');
});

test('it follows a symlink on the base branch to the file it points at', (context) => {
  const { folder, commit } = gitRepository(context);
  commit({ 'CLAUDE.md': 'the real rules', 'AGENTS.md': { symlinkTo: 'CLAUDE.md' } });

  prepare(folder);

  assert.equal(rules(folder, 'AGENTS.md'), 'the real rules');
});

test('a rules file missing on the base branch is not copied', (context) => {
  const { folder, commit, branch } = gitRepository(context);
  commit({ 'AGENTS.md': 'base agents' });
  branch();
  commit({ 'REVIEW.md': 'new in this pull request' });

  prepare(folder);

  assert.equal(existsSync(join(folder, '.karkhana-rules', 'REVIEW.md')), false);
});

test("it removes the pull request's Claude instructions and settings, at any depth", (context) => {
  const { folder, commit } = gitRepository(context);
  commit({
    'CLAUDE.md': 'top',
    'site/CLAUDE.md': 'nested',
    'CLAUDE.local.md': 'local',
    '.claude/settings.json': '{}',
    'site/.claude/rules/x.md': 'rule',
  });

  prepare(folder);

  for (const path of ['CLAUDE.md', 'site/CLAUDE.md', 'CLAUDE.local.md', '.claude', 'site/.claude']) {
    assert.equal(existsSync(join(folder, path)), false, path);
  }
});

test("it leaves karkhana's own checkout alone", (context) => {
  const { folder, commit, write } = gitRepository(context);
  commit({ 'AGENTS.md': 'base agents' });
  write({ '.karkhana/CLAUDE.md': 'karkhana', '.karkhana/.claude/skills/x.md': 'skill' });

  prepare(folder);

  assert.equal(readFileSync(join(folder, '.karkhana/CLAUDE.md'), 'utf8'), 'karkhana');
  assert.equal(existsSync(join(folder, '.karkhana/.claude/skills/x.md')), true);
});

test('a folder the pull request planted where the rules go is replaced, not written through', (context) => {
  const { folder, commit, write } = gitRepository(context);
  commit({ 'AGENTS.md': 'base agents', 'victim.js': 'untouched' });
  write({ '.karkhana-rules': { symlinkTo: '.' } });

  prepare(folder);

  assert.equal(lstatSync(join(folder, '.karkhana-rules')).isDirectory(), true);
  assert.equal(readFileSync(join(folder, 'victim.js'), 'utf8'), 'untouched');
  assert.equal(rules(folder, 'AGENTS.md'), 'base agents');
});
