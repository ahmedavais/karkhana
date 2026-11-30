import assert from 'node:assert/strict';
import { test } from 'node:test';
import { missingSections } from './pull-request-body.js';

const COMPLETE = `Adds the thing.

## Testing

npm test: 12 pass.

## Risk

Low: docs only.

## How to revert

gh pr revert on this pull request.
`;

test('a body with Testing, Risk and How to revert, each with text, misses nothing', () => {
  assert.deepEqual(missingSections(COMPLETE), []);
});

test('a body without How to revert misses it', () => {
  const body = COMPLETE.replace(/## How to revert[\s\S]*/, '');

  assert.deepEqual(missingSections(body), ['How to revert']);
});

test('a section with only blank lines under it is missing', () => {
  const body = COMPLETE.replace('Low: docs only.', '');

  assert.deepEqual(missingSections(body), ['Risk']);
});

test('an empty body misses every section', () => {
  assert.deepEqual(missingSections(''), ['Testing', 'Risk', 'How to revert']);
  assert.deepEqual(missingSections(null), ['Testing', 'Risk', 'How to revert']);
});

test('headings match at any level and in any case', () => {
  const body = COMPLETE.replace('## Testing', '### testing').replace('## Risk', '# RISK');

  assert.deepEqual(missingSections(body), []);
});

test('a section name inside a sentence is not a heading', () => {
  const body = COMPLETE.replace('## Risk\n\nLow: docs only.\n', 'The Risk is low.\n');

  assert.deepEqual(missingSections(body), ['Risk']);
});

test('a heading with its text left as a template comment is missing', () => {
  const body = COMPLETE.replace('npm test: 12 pass.', '<!-- How did you check it? -->');

  assert.deepEqual(missingSections(body), ['Testing']);
});

test('Windows line endings still count', () => {
  assert.deepEqual(missingSections(COMPLETE.replaceAll('\n', '\r\n')), []);
});

test('a heading inside a fenced code block is not a section', () => {
  const body = '## Testing\n\n```sh\nnpm test\n# Risk\ngit status\n# How to revert\ngit revert HEAD\n```\n';

  assert.deepEqual(missingSections(body), ['Risk', 'How to revert']);
});

test('a heading inside a tilde fence is not a section', () => {
  const body = '## Testing\n\nok\n\n~~~\n# Risk\nlow\n~~~\n\n## How to revert\n\ngh pr revert\n';

  assert.deepEqual(missingSections(body), ['Risk']);
});

test('headings inside a comment that spans sections are not sections', () => {
  const body = '## Testing\n\nnpm test\n\n<!--\n## Risk\n\nLow, medium or high\n\n## How to revert\n\ngh pr revert <number>\n-->\n';

  assert.deepEqual(missingSections(body), ['Risk', 'How to revert']);
});

test('a longer fence quoting a shorter one stays code until its own closing fence', () => {
  const body = '## Testing\n\nok\n\n````md\n```\n# Risk\nlow\n# How to revert\ngh pr revert\n```\n````\n';

  assert.deepEqual(missingSections(body), ['Risk', 'How to revert']);
});

test('a fence line with an info string inside a fence does not close it', () => {
  const body = '## Testing\n\nok\n\n```\n```js\n# Risk\nlow\n```\n';

  assert.deepEqual(missingSections(body), ['Risk', 'How to revert']);
});
