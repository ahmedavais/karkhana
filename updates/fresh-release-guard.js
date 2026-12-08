const MINIMUM_AGE_IN_DAYS = 14;
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const RANGE_KINDS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const FOLDER_PREFIX = 'node_modules/';
const INCLUSIVE_LOWER_BOUND = /^(?:\^|~|>=|=)?v?(\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.+-]*)?)$/;
const REGISTRY_ADDRESS = /^https?:\/\//;

function isOldEnough(releasedAt, refreshedAt) {
  return Boolean(releasedAt) && refreshedAt - new Date(releasedAt) >= MINIMUM_AGE_IN_DAYS * DAY_IN_MILLISECONDS;
}

function nameOf(folder, entry) {
  return entry.name ?? folder.slice(folder.lastIndexOf(FOLDER_PREFIX) + FOLDER_PREFIX.length);
}

function releaseKey(folder, entry) {
  return `${nameOf(folder, entry)}@${entry.version}`;
}

function isRegistryRelease(folder, entry) {
  return (
    folder.includes(FOLDER_PREFIX) &&
    Boolean(entry.version) &&
    !entry.link &&
    (entry.resolved === undefined || REGISTRY_ADDRESS.test(entry.resolved))
  );
}

function isProjectManifest(folder) {
  return !folder.includes(FOLDER_PREFIX);
}

function isLockedTheSameOn(baseLock, folder, entry) {
  const before = baseLock.packages[folder];
  return Boolean(before) && before.version === entry.version && before.resolved === entry.resolved;
}

function rangesTrustedFor(locks, name) {
  return Object.entries(locks.headLock.packages)
    .filter(([folder, entry]) => isProjectManifest(folder) || isLockedTheSameOn(locks.baseLock, folder, entry))
    .flatMap(([, manifest]) => RANGE_KINDS.map((kind) => manifest[kind]?.[name]))
    .filter((range) => typeof range === 'string');
}

function startsAt(range, version) {
  if (range.includes('||')) return false;
  const firstComparator = range.trim().split(/\s+/)[0];
  return INCLUSIVE_LOWER_BOUND.exec(firstComparator)?.[1] === version;
}

function isRequiredByATrustedRange(locks, { name, version }) {
  return rangesTrustedFor(locks, name).some((range) => startsAt(range, version));
}

function judgementOf(locks, release, refreshedAt) {
  if (isRequiredByATrustedRange(locks, release)) return 'excused';
  return isOldEnough(release.releasedAt, refreshedAt) ? 'oldEnough' : 'tooYoung';
}

export function judgedReleases(locks, releaseDates, refreshedAt) {
  const judged = { tooYoung: [], excused: [], oldEnough: [] };
  for (const { name, version } of newlyLockedReleases(locks.baseLock, locks.headLock)) {
    const release = { name, version, releasedAt: releaseDates[`${name}@${version}`] };
    judged[judgementOf(locks, release, refreshedAt)].push(release);
  }
  return judged;
}

function registryReleases(lock) {
  return Object.entries(lock.packages)
    .filter(([folder, entry]) => isRegistryRelease(folder, entry))
    .map(([folder, entry]) => releaseKey(folder, entry));
}

function asRelease(key) {
  const separator = key.lastIndexOf('@');
  return { name: key.slice(0, separator), version: key.slice(separator + 1) };
}

export function newlyLockedReleases(baseLock, headLock) {
  const onBase = new Set(registryReleases(baseLock));
  return [...new Set(registryReleases(headLock))].filter((key) => !onBase.has(key)).map(asRelease);
}
