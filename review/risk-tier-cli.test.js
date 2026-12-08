import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { gitRepository } from '../test-support/git-repository.js';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('./risk-tier-cli.js', import.meta.url));

function classify(folder, { changedFiles, currentLabels = [], baseRef = 'main' }) {
  const output = join(folder, 'github-output');
  writeFileSync(output, '');
  const run = spawnSync(process.execPath, [CLI], {
    cwd: folder,
    encoding: 'utf8',
    env: {
      ...process.env,
      BASE_REF: baseRef,
      CHANGED_FILES: changedFiles.join('\n'),
      CURRENT_LABELS: currentLabels.join('\n'),
      GITHUB_OUTPUT: output,
    },
  });
  return { ...run, output: readFileSync(output, 'utf8') };
}

test('it writes the tier for the changed files', (context) => {
  const { folder, commit } = gitRepository(context);
  commit({ 'README.md': 'hello' });

  const run = classify(folder, { changedFiles: ['README.md'] });

  assert.equal(run.status, 0);
  assert.equal(run.output, 'tier=low\n');
  assert.match(run.stdout, /risk: low/);
});

test("it reads the project's high-risk paths from the base branch, ignoring comments and blank lines", (context) => {
  const { folder, commit } = gitRepository(context);
  commit({ '.github/risk-paths': '# members are personal data\n\nsrc/data/**\n' });

  const run = classify(folder, { changedFiles: ['src/data/members.ts'] });

  assert.equal(run.output, 'tier=high\n');
});

test('a pull request that empties the file is still high', (context) => {
  const { folder, commit, branch } = gitRepository(context);
  commit({ '.github/risk-paths': 'src/members/**\n', 'src/members/list.ts': 'old' });
  branch();
  commit({ '.github/risk-paths': '', 'src/members/list.ts': 'new' });

  const run = classify(folder, { changedFiles: ['.github/risk-paths', 'src/members/list.ts'] });

  assert.equal(run.output, 'tier=high\n');
});

test('a path added on the base branch after the pull request branched counts, though its checkout lacks it', (context) => {
  const { folder, commit, branch, git } = gitRepository(context);
  commit({ 'src/members/list.ts': 'old' });
  branch();
  commit({ 'src/members/list.ts': 'new' });
  git('switch', '--quiet', 'main');
  commit({ '.github/risk-paths': 'src/members/**\n' });
  git('switch', '--quiet', 'change');

  const run = classify(folder, { changedFiles: ['src/members/list.ts'] });

  assert.equal(run.output, 'tier=high\n');
});

test('a project without the file uses the defaults alone', (context) => {
  const { folder, commit } = gitRepository(context);
  commit({ 'README.md': 'hello' });

  const run = classify(folder, { changedFiles: ['src/page.ts'] });

  assert.equal(run.output, 'tier=medium\n');
});

test('it keeps a higher risk label already on the pull request', (context) => {
  const { folder, commit } = gitRepository(context);
  commit({ 'README.md': 'hello' });

  const run = classify(folder, { changedFiles: ['README.md'], currentLabels: ['documentation', 'risk: high'] });

  assert.equal(run.output, 'tier=high\n');
});

test('a missing base branch fails instead of skipping the project paths', (context) => {
  const { folder, commit } = gitRepository(context);
  commit({ 'README.md': 'hello' });

  const run = classify(folder, { changedFiles: ['README.md'], baseRef: 'no-such-branch' });

  assert.equal(run.status, 1);
  assert.match(run.stdout, /::error::.*no-such-branch/);
  assert.equal(run.output, '');
});
