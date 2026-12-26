import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMMIT_PREFIXES, startsWithCommitPrefix } from './pull-request-title.js';

test('a title that starts with a listed prefix and says something passes', () => {
  for (const { prefix } of COMMIT_PREFIXES) {
    assert.equal(startsWithCommitPrefix(`${prefix}: Share the site pipeline`), true, prefix);
  }
});

test('a title with no prefix fails', () => {
  assert.equal(startsWithCommitPrefix('Share the Astro site pipeline'), false);
});

test('a prefix that is not on the list fails', () => {
  assert.equal(startsWithCommitPrefix('chore: Record the weekly words'), false);
  assert.equal(startsWithCommitPrefix('docs: Explain the alarm'), false);
});

test('a prefix needs its colon, one space and then text', () => {
  assert.equal(startsWithCommitPrefix('fix:Keep the alarm quiet'), false);
  assert.equal(startsWithCommitPrefix('fix Keep the alarm quiet'), false);
  assert.equal(startsWithCommitPrefix('fix: '), false);
  assert.equal(startsWithCommitPrefix('fix:'), false);
});

test('a prefix in other letter case fails, as the commit hook has it', () => {
  assert.equal(startsWithCommitPrefix('Fix: Keep the alarm quiet'), false);
});

test("a revert's title, as gh pr revert writes it, passes", () => {
  assert.equal(startsWithCommitPrefix('Revert "Share the Astro site pipeline"'), true);
});

test('a missing title fails', () => {
  assert.equal(startsWithCommitPrefix(undefined), false);
  assert.equal(startsWithCommitPrefix(''), false);
});
