import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { freshReleases, newlyLockedReleases } from './fresh-release-guard.js';

const registry = process.env.NPM_REGISTRY ?? 'https://registry.npmjs.org';
const NO_LOCK = { packages: {} };

class RegistryRefusal extends Error {}

function gitSucceeds(...args) {
  try {
    execFileSync('git', args, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

const LARGEST_LOCK_FILE_IN_BYTES = 256 * 1024 * 1024;

function gitOutput(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: LARGEST_LOCK_FILE_IN_BYTES });
}

function baseLock(path) {
  if (!gitSucceeds('cat-file', '-e', `${process.env.BASE_REF}:${path}`)) return NO_LOCK;
  return JSON.parse(gitOutput('show', `${process.env.BASE_REF}:${path}`));
}

async function releaseDatesOf(name) {
  const response = await fetch(`${registry}/${name.replace('/', '%2F')}`);
  if (!response.ok) throw new RegistryRefusal(`The registry answered ${response.status} for ${name}`);
  const { time } = await response.json();
  return time ?? {};
}

async function releaseDatesFor(releases) {
  const datesByName = new Map();
  for (const { name } of releases) {
    if (!datesByName.has(name)) datesByName.set(name, await releaseDatesOf(name));
  }
  return Object.fromEntries(
    releases.map(({ name, version }) => [`${name}@${version}`, datesByName.get(name)[version]]),
  );
}

async function checkLockFile(path, refreshedAt) {
  if (!existsSync(path)) return { checked: 0, fresh: [] };
  const locks = { baseLock: baseLock(path), headLock: JSON.parse(readFileSync(path, 'utf8')) };
  const releases = newlyLockedReleases(locks.baseLock, locks.headLock);
  const releaseDates = await releaseDatesFor(releases);
  const fresh = freshReleases(locks, releaseDates, refreshedAt).map((release) => ({ path, ...release }));
  return { checked: releases.length, fresh };
}

function describe({ name, version, releasedAt }) {
  if (!releasedAt) return `${name} ${version} has no release date on the registry`;
  return `${name} ${version} was released on ${releasedAt}, less than 14 days before this refresh`;
}

async function main() {
  if (!gitSucceeds('rev-parse', '--verify', '--quiet', `${process.env.BASE_REF}^{commit}`)) {
    console.log(`::error::No base branch ${process.env.BASE_REF} to compare with`);
    return 1;
  }
  const refreshedAt = new Date(gitOutput('log', '-1', '--format=%cI', 'HEAD').trim());
  const isLockFile = (path) => path.split('/').at(-1) === 'package-lock.json';
  const lockFiles = process.env.CHANGED_FILES.split('\n').filter(isLockFile);
  let checked = 0;
  const fresh = [];
  for (const path of lockFiles) {
    const result = await checkLockFile(path, refreshedAt);
    checked += result.checked;
    fresh.push(...result.fresh);
  }

  for (const release of fresh) console.log(`::error file=${release.path}::${describe(release)}`);
  if (fresh.length === 0) console.log(`All ${checked} releases this refresh newly locks are at least 14 days old`);
  return fresh.length > 0 ? 1 : 0;
}

try {
  process.exitCode = await main();
} catch (error) {
  if (!(error instanceof RegistryRefusal)) throw error;
  console.log(`::error::${error.message}`);
  process.exitCode = 1;
}
