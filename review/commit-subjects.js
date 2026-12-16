export const COMMIT_PREFIXES = ['feat', 'fix', 'clean', 'test', 'doc', 'content', 'ci', 'ai-tooling'];

const WRITTEN_BY_GIT = /^(Revert "|fixup! |squash! |amend! )/;

export function verdictOn(subjects) {
  if (subjects.length === 0) {
    return { passed: false, message: 'No commit subjects to check. Reading the commits must have failed.' };
  }
  const offenders = subjects.filter((subject) => !writtenByGit(subject) && !startsWithAPrefix(subject));
  if (offenders.length > 0) return { passed: false, message: offListReport(offenders) };
  return { passed: true, message: `${subjects.length} commit subjects checked, all start with an allowed prefix.` };
}

function writtenByGit(subject) {
  return WRITTEN_BY_GIT.test(subject);
}

function startsWithAPrefix(subject) {
  return COMMIT_PREFIXES.some((prefix) => subject.startsWith(`${prefix}: `));
}

function offListReport(offenders) {
  return [
    `Start each commit message and pull request title with one of: ${COMMIT_PREFIXES.join(', ')}.`,
    'These are outside that list:',
    ...offenders.map((subject) => `  ${subject}`),
  ].join('\n');
}
