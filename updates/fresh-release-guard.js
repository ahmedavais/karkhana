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

function rangesFromManifestsOutside(headLock, releases, name) {
  const underCheck = new Set(releases.map(({ name: releaseName, version }) => `${releaseName}@${version}`));
  return Object.entries(headLock.packages)
    .filter(([folder, entry]) => !(isRegistryRelease(folder, entry) && underCheck.has(releaseKey(folder, entry))))
    .flatMap(([, manifest]) => RANGE_KINDS.map((kind) => manifest[kind]?.[name]))
    .filter((range) => typeof range === 'string');
}

function startsAt(range, version) {
  if (range.includes('||')) return false;
  const firstComparator = range.trim().split(/\s+/)[0];
  return INCLUSIVE_LOWER_BOUND.exec(firstComparator)?.[1] === version;
}

function isRequiredByARange(headLock, releases, { name, version }) {
  return rangesFromManifestsOutside(headLock, releases, name).some((range) => startsAt(range, version));
}

export function freshReleases(headLock, releases, releaseDates, refreshedAt) {
  return releases
    .filter((release) => !isRequiredByARange(headLock, releases, release))
    .map(({ name, version }) => ({ name, version, releasedAt: releaseDates[`${name}@${version}`] }))
    .filter(({ releasedAt }) => !isOldEnough(releasedAt, refreshedAt));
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
