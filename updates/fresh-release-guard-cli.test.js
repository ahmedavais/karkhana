import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('./fresh-release-guard-cli.js', import.meta.url));
const REFRESHED_AT = '2026-12-14T09:00:00Z';

function lockWithVite(version) {
  return JSON.stringify({
    packages: {
      '': { dependencies: { astro: '^5.0.0' } },
      'node_modules/astro': { version: '5.0.0', resolved: 'https://registry.npmjs.org/astro/-/astro-5.0.0.tgz' },
      'node_modules/vite': { version, resolved: `https://registry.npmjs.org/vite/-/vite-${version}.tgz` },
    },
  });
}

function repository(context) {
  const folder = mkdtempSync(join(tmpdir(), 'fresh-release-guard-'));
  context.after(() => rmSync(folder, { recursive: true, force: true }));
  const withoutPersonalConfig = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_COMMITTER_DATE: REFRESHED_AT };
  const git = (...args) => execFileSync('git', args, { cwd: folder, env: withoutPersonalConfig });
  git('init', '--quiet', '--initial-branch=main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  const commit = (files) => {
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(folder, path)), { recursive: true });
      writeFileSync(join(folder, path), content);
    }
    git('add', '.');
    git('commit', '--quiet', '--message', 'change');
  };
  return { folder, commit, branch: () => git('switch', '--quiet', '--create', 'update') };
}

async function registry(context, releaseDates) {
  const asked = [];
  const server = createServer((request, response) => {
    const name = decodeURIComponent(request.url.slice(1));
    asked.push(name);
    const time = releaseDates[name];
    response.writeHead(time ? 200 : 404, { 'content-type': 'application/json' });
    response.end(JSON.stringify(time ? { name, time } : { error: 'Not found' }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  context.after(() => server.close());
  return { url: `http://127.0.0.1:${server.address().port}`, asked };
}

function guard(folder, registryUrl, changedFiles, baseRef = 'main') {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [CLI],
      {
        cwd: folder,
        encoding: 'utf8',
        env: { ...process.env, BASE_REF: baseRef, CHANGED_FILES: changedFiles.join('\n'), NPM_REGISTRY: registryUrl },
      },
      (error, stdout) => resolve({ status: error ? error.code : 0, stdout }),
    );
  });
}

test('a refresh that locks a release younger than 14 days fails naming it and its release date', async (context) => {
  const { folder, commit, branch } = repository(context);
  commit({ 'package-lock.json': lockWithVite('6.2.5') });
  branch();
  commit({ 'package-lock.json': lockWithVite('6.2.6') });
  const { url } = await registry(context, { vite: { '6.2.6': '2026-12-11T00:00:00Z' } });

  const run = await guard(folder, url, ['package-lock.json']);

  assert.equal(run.status, 1);
  assert.match(
    run.stdout,
    /::error file=package-lock\.json::vite 6\.2\.6 was released on 2026-12-11T00:00:00Z, less than 14 days before this refresh/,
  );
});

test('a refresh of releases old enough passes, asking the registry only about what it newly locks', async (context) => {
  const { folder, commit, branch } = repository(context);
  commit({ 'package-lock.json': lockWithVite('6.2.5') });
  branch();
  commit({ 'package-lock.json': lockWithVite('6.2.6') });
  const registryRun = await registry(context, { vite: { '6.2.6': '2026-11-20T00:00:00Z' } });

  const run = await guard(folder, registryRun.url, ['package-lock.json']);

  assert.equal(run.status, 0);
  assert.match(run.stdout, /1 of 1 releases this refresh newly locks were judged on age, and all are at least 14 days old/);
  assert.deepEqual(registryRun.asked, ['vite']);
});

test('a young release a range excuses passes, named as excused rather than old enough', async (context) => {
  const { folder, commit, branch } = repository(context);
  commit({ 'package.json': '{}', 'package-lock.json': lockWithVite('6.2.5') });
  branch();
  const excusingLock = JSON.parse(lockWithVite('6.2.6'));
  excusingLock.packages[''].dependencies.vite = '^6.2.6';
  commit({ 'package-lock.json': JSON.stringify(excusingLock) });
  const { url } = await registry(context, { vite: { '6.2.6': '2026-12-11T00:00:00Z' } });

  const run = await guard(folder, url, ['package-lock.json']);

  assert.equal(run.status, 0);
  assert.match(
    run.stdout,
    /::notice file=package-lock\.json::vite 6\.2\.6, released on 2026-12-11T00:00:00Z, is excused: a range in the project's manifests or a package locked before the refresh starts at it/,
  );
  assert.match(run.stdout, /0 of 1 releases this refresh newly locks were judged on age, and all are at least 14 days old/);
});

test('a release the registry has no date for fails, so a person looks', async (context) => {
  const { folder, commit, branch } = repository(context);
  commit({ 'package-lock.json': lockWithVite('6.2.5') });
  branch();
  commit({ 'package-lock.json': lockWithVite('6.2.6') });
  const { url } = await registry(context, { vite: { '6.2.5': '2026-11-20T00:00:00Z' } });

  const run = await guard(folder, url, ['package-lock.json']);

  assert.equal(run.status, 1);
  assert.match(run.stdout, /::error file=package-lock\.json::vite 6\.2\.6 has no release date on the registry/);
});

test('a package the registry does not know fails rather than passing unchecked', async (context) => {
  const { folder, commit, branch } = repository(context);
  commit({ 'package-lock.json': lockWithVite('6.2.5') });
  branch();
  commit({ 'package-lock.json': lockWithVite('6.2.6') });
  const { url } = await registry(context, {});

  const run = await guard(folder, url, ['package-lock.json']);

  assert.equal(run.status, 1);
  assert.match(run.stdout, /::error::The registry answered 404 for vite/);
});

test("a lock file the base branch doesn't have counts every release as new", async (context) => {
  const { folder, commit, branch } = repository(context);
  commit({ 'README.md': 'project' });
  branch();
  commit({ 'site/package-lock.json': lockWithVite('6.2.6') });
  const { url } = await registry(context, {
    astro: { '5.0.0': '2026-11-01T00:00:00Z' },
    vite: { '6.2.6': '2026-12-11T00:00:00Z' },
  });

  const run = await guard(folder, url, ['site/package-lock.json']);

  assert.equal(run.status, 1);
  assert.match(run.stdout, /::error file=site\/package-lock\.json::vite 6\.2\.6/);
});

test('a base lock file larger than a mebibyte is read whole', async (context) => {
  const { folder, commit, branch } = repository(context);
  const lockWithPadding = (version) => {
    const lockFile = JSON.parse(lockWithVite(version));
    for (let index = 0; index < 12000; index += 1) {
      lockFile.packages[`node_modules/padding-${index}`] = {
        version: '1.0.0',
        resolved: 'git+ssh://git@example.com/padding.git#0000000000000000000000000000000000000000',
      };
    }
    return JSON.stringify(lockFile);
  };
  commit({ 'package-lock.json': lockWithPadding('6.2.5') });
  branch();
  commit({ 'package-lock.json': lockWithPadding('6.2.6') });
  const { url } = await registry(context, { vite: { '6.2.6': '2026-11-20T00:00:00Z' } });

  const run = await guard(folder, url, ['package-lock.json']);

  assert.equal(run.status, 0);
  assert.match(run.stdout, /1 of 1 releases this refresh newly locks were judged on age, and all are at least 14 days old/);
});

test('a lock file the pull request deletes passes', async (context) => {
  const { folder, commit, branch } = repository(context);
  commit({ 'README.md': 'project', 'site/package-lock.json': lockWithVite('6.2.5') });
  branch();
  rmSync(join(folder, 'site'), { recursive: true });
  commit({});
  const { url } = await registry(context, {});

  const run = await guard(folder, url, ['site/package-lock.json']);

  assert.equal(run.status, 0);
});

test('a base branch that does not exist fails rather than passing unchecked', async (context) => {
  const { folder, commit } = repository(context);
  commit({ 'package-lock.json': lockWithVite('6.2.6') });
  const { url } = await registry(context, {});

  const run = await guard(folder, url, ['package-lock.json'], 'origin/missing');

  assert.equal(run.status, 1);
  assert.match(run.stdout, /::error::No base branch origin\/missing to compare with/);
});
