export const COMMIT_PREFIXES = [
  { prefix: 'feat', means: 'new behavior' },
  { prefix: 'fix', means: 'corrects behavior that was wrong or missing' },
  { prefix: 'clean', means: 'refactoring or structural change, no behavior change' },
  { prefix: 'test', means: 'test-only change, such as a useful test that already passes' },
  { prefix: 'doc', means: 'documentation created or updated' },
  { prefix: 'content', means: "copy that a site's readers see" },
  { prefix: 'ci', means: 'build, lint, checks, or pipelines' },
  { prefix: 'ai-tooling', means: 'agent instructions, skills, hooks, or harness settings' },
];

const WRITTEN_BY_GIT = /^Revert "/;

function saysSomethingAfter(prefix, title) {
  const rest = title.slice(`${prefix}: `.length);
  return title.startsWith(`${prefix}: `) && rest.trim() !== '';
}

export function startsWithCommitPrefix(title = '') {
  return (
    WRITTEN_BY_GIT.test(title) || COMMIT_PREFIXES.some(({ prefix }) => saysSomethingAfter(prefix, title))
  );
}
