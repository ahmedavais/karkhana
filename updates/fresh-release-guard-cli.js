import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { judgedReleases, newlyLockedReleases } from './fresh-release-guard.js';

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

async function judgeLockFile(path, refreshedAt) {
  if (!existsSync(path)) return { tooYoung: [], excused: [], oldEnough: [] };
  const locks = { baseLock: baseLock(path), headLock: JSON.parse(readFileSync(path, 'utf8')) };
  const releaseDates = await releaseDatesFor(newlyLockedReleases(locks.baseLock, locks.headLock));
  const judged = judgedReleases(locks, releaseDates, refreshedAt);
  const inThisFile = (releases) => releases.map((release) => ({ path, ...release }));
  return {
    tooYoung: inThisFile(judged.tooYoung),
    excused: inThisFile(judged.excused),
    oldEnough: inThisFile(judged.oldEnough),
  };
}

function describeTooYoung({ name, version, releasedAt }) {
  if (!releasedAt) return `${name} ${version} has no release date on the registry`;
  return `${name} ${version} was released on ${releasedAt}, less than 14 days before this refresh`;
}

function describeExcused({ name, version, releasedAt }) {
  const range = "a range in the project's manifests or a package locked before the refresh starts at it";
  return `${name} ${version}, released on ${releasedAt ?? 'an unknown date'}, is excused: ${range}`;
}

async function main() {
  if (!gitSucceeds('rev-parse', '--verify', '--quiet', `${process.env.BASE_REF}^{commit}`)) {
    console.log(`::error::No base branch ${process.env.BASE_REF} to compare with`);
    return 1;
  }
  const refreshedAt = new Date(gitOutput('log', '-1', '--format=%cI', 'HEAD').trim());
  const isLockFile = (path) => path.split('/').at(-1) === 'package-lock.json';
  const judged = { tooYoung: [], excused: [], oldEnough: [] };
  for (const path of process.env.CHANGED_FILES.split('\n').filter(isLockFile)) {
    const inFile = await judgeLockFile(path, refreshedAt);
    for (const judgement of Object.keys(judged)) judged[judgement].push(...inFile[judgement]);
  }

  for (const release of judged.excused) console.log(`::notice file=${release.path}::${describeExcused(release)}`);
  for (const release of judged.tooYoung) console.log(`::error file=${release.path}::${describeTooYoung(release)}`);
  if (judged.tooYoung.length > 0) return 1;
  const total = judged.excused.length + judged.oldEnough.length;
  console.log(
    `${judged.oldEnough.length} of ${total} releases this refresh newly locks were judged on age, and all are at least 14 days old`,
  );
  return 0;
}

try {
  process.exitCode = await main();
} catch (error) {
  if (!(error instanceof RegistryRefusal)) throw error;
  console.log(`::error::${error.message}`);
  process.exitCode = 1;
}
