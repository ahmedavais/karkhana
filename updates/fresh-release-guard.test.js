import assert from 'node:assert/strict';
import { test } from 'node:test';
import { freshReleases, newlyLockedReleases } from './fresh-release-guard.js';

const REFRESHED_AT = new Date('2026-12-14T09:00:00Z');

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

test('a transitive release younger than 14 days is fresh', () => {
  const headLock = lock({ ...registryPackage('astro', '5.0.0'), ...registryPackage('vite', '6.2.6') });
  const releaseDates = { 'vite@6.2.6': '2026-12-11T00:00:00Z' };

  assert.deepEqual(freshReleases(headLock, [{ name: 'vite', version: '6.2.6' }], releaseDates, REFRESHED_AT), [
    { name: 'vite', version: '6.2.6', releasedAt: '2026-12-11T00:00:00Z' },
  ]);
});

test('a release at least 14 days old is not fresh', () => {
  const headLock = lock({ ...registryPackage('vite', '6.2.6') });
  const releaseDates = { 'vite@6.2.6': '2026-11-30T09:00:00Z' };

  assert.deepEqual(freshReleases(headLock, [{ name: 'vite', version: '6.2.6' }], releaseDates, REFRESHED_AT), []);
});

test('a release with no release date counts as fresh, so a person looks', () => {
  const headLock = lock({ ...registryPackage('vite', '6.2.6') });

  assert.deepEqual(freshReleases(headLock, [{ name: 'vite', version: '6.2.6' }], {}, REFRESHED_AT), [
    { name: 'vite', version: '6.2.6', releasedAt: undefined },
  ]);
});

test("a security fix the project's range starts at is not counted", () => {
  const headLock = {
    packages: { '': { devDependencies: { astro: '^5.3.1' } }, ...registryPackage('astro', '5.3.1') },
  };
  const releaseDates = { 'astro@5.3.1': '2026-12-09T00:00:00Z' };

  assert.deepEqual(freshReleases(headLock, [{ name: 'astro', version: '5.3.1' }], releaseDates, REFRESHED_AT), []);
});

test("a version a locked package's own range starts at is not counted", () => {
  const headLock = lock({ ...registryPackage('astro', '5.3.1', { vite: '~6.2.6' }), ...registryPackage('vite', '6.2.6') });
  const releaseDates = { 'vite@6.2.6': '2026-12-11T00:00:00Z' };

  assert.deepEqual(freshReleases(headLock, [{ name: 'vite', version: '6.2.6' }], releaseDates, REFRESHED_AT), []);
});

test('a range that only allows the fresh version still counts it', () => {
  const headLock = lock({ ...registryPackage('astro', '5.3.1', { vite: '^6.2.0' }), ...registryPackage('vite', '6.2.6') });
  const releaseDates = { 'vite@6.2.6': '2026-12-11T00:00:00Z' };

  assert.equal(freshReleases(headLock, [{ name: 'vite', version: '6.2.6' }], releaseDates, REFRESHED_AT).length, 1);
});

for (const range of ['6.2.6', '=6.2.6', 'v6.2.6', '>=6.2.6', '>=6.2.6 <7', '^6.2.6']) {
  test(`the range ${range} starts at 6.2.6`, () => {
    const headLock = lock({ ...registryPackage('astro', '5.3.1', { vite: range }), ...registryPackage('vite', '6.2.6') });
    const releaseDates = { 'vite@6.2.6': '2026-12-11T00:00:00Z' };

    assert.deepEqual(freshReleases(headLock, [{ name: 'vite', version: '6.2.6' }], releaseDates, REFRESHED_AT), []);
  });
}

for (const range of ['>6.2.6', '6.2.x', '^6.2.0 || ^6.2.6', '*']) {
  test(`the range ${range} counts as not starting at 6.2.6`, () => {
    const headLock = lock({ ...registryPackage('astro', '5.3.1', { vite: range }), ...registryPackage('vite', '6.2.6') });
    const releaseDates = { 'vite@6.2.6': '2026-12-11T00:00:00Z' };

    assert.equal(freshReleases(headLock, [{ name: 'vite', version: '6.2.6' }], releaseDates, REFRESHED_AT).length, 1);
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
