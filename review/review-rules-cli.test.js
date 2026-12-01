import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('./review-rules-cli.js', import.meta.url));

function repository(context) {
  const folder = mkdtempSync(join(tmpdir(), 'review-rules-'));
  context.after(() => rmSync(folder, { recursive: true, force: true }));
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null' };
  const git = (...args) => execFileSync('git', args, { cwd: folder, env });
  git('init', '--quiet', '--initial-branch=main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  const write = (files) => {
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(folder, path)), { recursive: true });
      if (content.symlinkTo) symlinkSync(content.symlinkTo, join(folder, path));
      else writeFileSync(join(folder, path), content);
    }
  };
  const commit = (files) => {
    write(files);
    git('add', '.');
    git('commit', '--quiet', '--message', 'change');
  };
  return { folder, commit, write, branch: () => git('switch', '--quiet', '--create', 'change') };
}

function prepare(folder) {
  return spawnSync(process.execPath, [CLI], { cwd: folder, encoding: 'utf8', env: { ...process.env, BASE_REF: 'main' } });
}

const rules = (folder, name) => readFileSync(join(folder, '.karkhana-rules', name), 'utf8');

test("it copies the base branch's AGENTS.md and REVIEW.md, not the pull request's", (context) => {
  const { folder, commit, branch } = repository(context);
  commit({ 'AGENTS.md': 'base agents', 'REVIEW.md': 'base review' });
  branch();
  commit({ 'AGENTS.md': 'loosened agents', 'REVIEW.md': 'skip everything' });

  assert.equal(prepare(folder).status, 0);
  assert.equal(rules(folder, 'AGENTS.md'), 'base agents');
  assert.equal(rules(folder, 'REVIEW.md'), 'base review');
});

test('it follows a symlink on the base branch to the file it points at', (context) => {
  const { folder, commit } = repository(context);
  commit({ 'CLAUDE.md': 'the real rules', 'AGENTS.md': { symlinkTo: 'CLAUDE.md' } });

  prepare(folder);

  assert.equal(rules(folder, 'AGENTS.md'), 'the real rules');
});

test('a rules file missing on the base branch is not copied', (context) => {
  const { folder, commit, branch } = repository(context);
  commit({ 'AGENTS.md': 'base agents' });
  branch();
  commit({ 'REVIEW.md': 'new in this pull request' });

  prepare(folder);

  assert.equal(existsSync(join(folder, '.karkhana-rules', 'REVIEW.md')), false);
});

test("it removes the pull request's Claude instructions and settings, at any depth", (context) => {
  const { folder, commit } = repository(context);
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
  const { folder, commit, write } = repository(context);
  commit({ 'AGENTS.md': 'base agents' });
  write({ '.karkhana/CLAUDE.md': 'karkhana', '.karkhana/.claude/skills/x.md': 'skill' });

  prepare(folder);

  assert.equal(readFileSync(join(folder, '.karkhana/CLAUDE.md'), 'utf8'), 'karkhana');
  assert.equal(existsSync(join(folder, '.karkhana/.claude/skills/x.md')), true);
});

test('a folder the pull request planted where the rules go is replaced, not written through', (context) => {
  const { folder, commit, write } = repository(context);
  commit({ 'AGENTS.md': 'base agents', 'victim.js': 'untouched' });
  write({ '.karkhana-rules': { symlinkTo: '.' } });

  prepare(folder);

  assert.equal(lstatSync(join(folder, '.karkhana-rules')).isDirectory(), true);
  assert.equal(readFileSync(join(folder, 'victim.js'), 'utf8'), 'untouched');
  assert.equal(rules(folder, 'AGENTS.md'), 'base agents');
});
