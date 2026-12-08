const MINIMUM_AGE_IN_DAYS = 14;
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const RANGE_KINDS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const INCLUSIVE_LOWER_BOUND = /^(?:\^|~|>=|=)?v?(\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.+-]*)?)$/;

function isOldEnough(releasedAt, refreshedAt) {
  return Boolean(releasedAt) && refreshedAt - new Date(releasedAt) >= MINIMUM_AGE_IN_DAYS * DAY_IN_MILLISECONDS;
}

function rangesFor(headLock, name) {
  return Object.values(headLock.packages)
    .flatMap((manifest) => RANGE_KINDS.map((kind) => manifest[kind]?.[name]))
    .filter((range) => typeof range === 'string');
}

function startsAt(range, version) {
  if (range.includes('||')) return false;
  const firstComparator = range.trim().split(/\s+/)[0];
  return INCLUSIVE_LOWER_BOUND.exec(firstComparator)?.[1] === version;
}

function isRequiredByARange(headLock, { name, version }) {
  return rangesFor(headLock, name).some((range) => startsAt(range, version));
}

export function freshReleases(headLock, releases, releaseDates, refreshedAt) {
  return releases
    .filter((release) => !isRequiredByARange(headLock, release))
    .map(({ name, version }) => ({ name, version, releasedAt: releaseDates[`${name}@${version}`] }))
    .filter(({ releasedAt }) => !isOldEnough(releasedAt, refreshedAt));
}
