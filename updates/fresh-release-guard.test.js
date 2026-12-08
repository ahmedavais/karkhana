import assert from 'node:assert/strict';
import { test } from 'node:test';
import { judgedReleases, newlyLockedReleases } from './fresh-release-guard.js';

const REFRESHED_AT = new Date('2026-12-14T09:00:00Z');
const THREE_DAYS_OLD = '2026-12-11T00:00:00Z';

function lock(packages) {
  return { packages: { '': { dependencies: { astro: '^5.0.0' } }, ...packages } };
}

function registryPackage(name, version, dependencies) {
  return {
    [`node_modules/${name}`]: {
      version,
      resolved: `https://registry.npmjs.org/${name}/-/${name.split('/').at(-1)}-${version}.tgz`,
      ...(dependencies && { dependencies }),
    },
  };
}

function freshIn(baseLock, headLock, releaseDates) {
  return judgedReleases({ baseLock, headLock }, releaseDates, REFRESHED_AT).tooYoung;
}

const astroBefore = (dependencies) => registryPackage('astro', '5.3.1', dependencies);

test('a transitive release younger than 14 days is fresh', () => {
  const baseLock = lock({ ...astroBefore(), ...registryPackage('vite', '6.2.5') });
  const headLock = lock({ ...astroBefore(), ...registryPackage('vite', '6.2.6') });

  assert.deepEqual(freshIn(baseLock, headLock, { 'vite@6.2.6': THREE_DAYS_OLD }), [
    { name: 'vite', version: '6.2.6', releasedAt: THREE_DAYS_OLD },
  ]);
});

test('a release at least 14 days old is not fresh', () => {
  const headLock = lock({ ...registryPackage('vite', '6.2.6') });

  assert.deepEqual(freshIn(lock({}), headLock, { 'vite@6.2.6': '2026-11-30T09:00:00Z' }), []);
});

test('a release the refresh did not newly lock is not checked', () => {
  const both = lock({ ...registryPackage('vite', '6.2.6') });

  assert.deepEqual(freshIn(both, both, { 'vite@6.2.6': THREE_DAYS_OLD }), []);
});

test('a release with no release date counts as fresh, so a person looks', () => {
  const headLock = lock({ ...registryPackage('vite', '6.2.6') });

  assert.deepEqual(freshIn(lock({}), headLock, {}), [{ name: 'vite', version: '6.2.6', releasedAt: undefined }]);
});

test("a security fix the project's range starts at is not counted", () => {
  const manifest = { '': { devDependencies: { astro: '^5.3.1' } } };
  const headLock = { packages: { ...manifest, ...astroBefore() } };

  assert.deepEqual(freshIn({ packages: manifest }, headLock, { 'astro@5.3.1': THREE_DAYS_OLD }), []);
});

test('a workspace manifest can excuse a security fix it starts at', () => {
  const manifests = { '': { workspaces: ['site'] }, site: { name: 'site', dependencies: { astro: '^5.3.1' } } };
  const headLock = { packages: { ...manifests, ...astroBefore() } };

  assert.deepEqual(freshIn({ packages: manifests }, headLock, { 'astro@5.3.1': THREE_DAYS_OLD }), []);
});

test("a version the range of a package locked before the refresh starts at is not counted", () => {
  const baseLock = lock({ ...astroBefore({ vite: '~6.2.6' }) });
  const headLock = lock({ ...astroBefore({ vite: '~6.2.6' }), ...registryPackage('vite', '6.2.6') });

  assert.deepEqual(freshIn(baseLock, headLock, { 'vite@6.2.6': THREE_DAYS_OLD }), []);
});

test('the judgement keeps excused releases apart from those old enough', () => {
  const baseLock = lock({ ...astroBefore({ vite: '~6.2.6' }) });
  const headLock = lock({
    ...astroBefore({ vite: '~6.2.6' }),
    ...registryPackage('vite', '6.2.6'),
    ...registryPackage('rollup', '4.30.0'),
  });
  const releaseDates = { 'vite@6.2.6': THREE_DAYS_OLD, 'rollup@4.30.0': '2026-11-01T00:00:00Z' };

  assert.deepEqual(judgedReleases({ baseLock, headLock }, releaseDates, REFRESHED_AT), {
    tooYoung: [],
    excused: [{ name: 'vite', version: '6.2.6', releasedAt: THREE_DAYS_OLD }],
    oldEnough: [{ name: 'rollup', version: '4.30.0', releasedAt: '2026-11-01T00:00:00Z' }],
  });
});

test('two fresh releases that pin each other do not excuse each other', () => {
  const headLock = lock({
    ...registryPackage('a', '3.1.1', { b: '2.4.1' }),
    ...registryPackage('b', '2.4.1', { a: '3.1.1' }),
  });

  assert.equal(freshIn(lock({}), headLock, { 'a@3.1.1': THREE_DAYS_OLD, 'b@2.4.1': THREE_DAYS_OLD }).length, 2);
});

test('a git dependency the refresh moved to a new commit does not excuse a fresh release', () => {
  const gitTool = (commit) => ({
    'node_modules/tool': {
      version: '1.0.0',
      resolved: `git+ssh://git@github.com/someone/tool.git#${commit}`,
      dependencies: { 'left-pad': '1.4.0' },
    },
  });
  const baseLock = lock({ ...gitTool('aaaaaaa') });
  const headLock = lock({ ...gitTool('bbbbbbb'), ...registryPackage('left-pad', '1.4.0') });

  assert.equal(freshIn(baseLock, headLock, { 'left-pad@1.4.0': THREE_DAYS_OLD }).length, 1);
});

test('a range that only allows the fresh version still counts it', () => {
  const baseLock = lock({ ...astroBefore({ vite: '^6.2.0' }) });
  const headLock = lock({ ...astroBefore({ vite: '^6.2.0' }), ...registryPackage('vite', '6.2.6') });

  assert.equal(freshIn(baseLock, headLock, { 'vite@6.2.6': THREE_DAYS_OLD }).length, 1);
});

for (const range of ['6.2.6', '=6.2.6', 'v6.2.6', '>=6.2.6', '>=6.2.6 <7', '^6.2.6']) {
  test(`the range ${range} starts at 6.2.6`, () => {
    const baseLock = lock({ ...astroBefore({ vite: range }) });
    const headLock = lock({ ...astroBefore({ vite: range }), ...registryPackage('vite', '6.2.6') });

    assert.deepEqual(freshIn(baseLock, headLock, { 'vite@6.2.6': THREE_DAYS_OLD }), []);
  });
}

for (const range of ['>6.2.6', '6.2.x', '^6.2.0 || ^6.2.6', '*']) {
  test(`the range ${range} counts as not starting at 6.2.6`, () => {
    const baseLock = lock({ ...astroBefore({ vite: range }) });
    const headLock = lock({ ...astroBefore({ vite: range }), ...registryPackage('vite', '6.2.6') });

    assert.equal(freshIn(baseLock, headLock, { 'vite@6.2.6': THREE_DAYS_OLD }).length, 1);
  });
}

test('a refresh newly locks the registry releases its base did not have', () => {
  const baseLock = lock({ ...registryPackage('astro', '5.0.0'), ...registryPackage('vite', '6.2.5') });
  const headLock = lock({
    ...registryPackage('astro', '5.0.0'),
    ...registryPackage('vite', '6.2.6'),
    ...registryPackage('@types/node', '24.1.0'),
  });

  assert.deepEqual(newlyLockedReleases(baseLock, headLock), [
    { name: 'vite', version: '6.2.6' },
    { name: '@types/node', version: '24.1.0' },
  ]);
});

test('a release nested under another package is named after its own folder, once', () => {
  const nested = (parent) => ({
    [`node_modules/${parent}/node_modules/@scope/tool`]: {
      version: '2.0.1',
      resolved: 'https://registry.npmjs.org/@scope/tool/-/tool-2.0.1.tgz',
    },
  });
  const headLock = lock({ ...nested('astro'), ...nested('vite') });

  assert.deepEqual(newlyLockedReleases(lock({}), headLock), [{ name: '@scope/tool', version: '2.0.1' }]);
});

test('a git dependency or a linked folder is not a registry release', () => {
  const headLock = lock({
    'node_modules/karkhana': { version: '0.0.0', resolved: 'git+ssh://git@github.com/ahmedavais/karkhana.git#57b586b' },
    'node_modules/local': { resolved: 'packages/local', link: true },
  });

  assert.deepEqual(newlyLockedReleases(lock({}), headLock), []);
});

test('a locked package with no resolved address is still a registry release', () => {
  const headLock = lock({ 'node_modules/vite': { version: '6.2.6', integrity: 'sha512-x' } });

  assert.deepEqual(newlyLockedReleases(lock({}), headLock), [{ name: 'vite', version: '6.2.6' }]);
});

test('a local file, a workspace folder or its link is not a registry release', () => {
  const headLock = lock({
    site: { name: 'site', version: '1.0.0' },
    'node_modules/site': { resolved: 'site', link: true },
    'node_modules/vendored': { version: '1.0.0', resolved: 'file:vendor/vendored-1.0.0.tgz' },
  });

  assert.deepEqual(newlyLockedReleases(lock({}), headLock), []);
});
