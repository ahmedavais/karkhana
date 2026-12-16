import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMMIT_PREFIXES, verdictOn } from './commit-subjects.js';

for (const prefix of COMMIT_PREFIXES) {
  test(`a subject starting with ${prefix} passes`, () => {
    const subjects = [`${prefix}: Say what changed`];

    const verdict = verdictOn(subjects);

    assert.equal(verdict.passed, true);
  });
}

for (const subject of [
  'Nudge first-month players to look at where people are (#138)',
  'build(deps-dev): bump knip',
  'chore: Teach cspell anthropics and Greptile',
  'docs: Record why Bot Fight Mode stays off',
  'Feat: Capital letters are a different prefix',
  'feat:No space after the colon',
  'feature: A word that only starts like a prefix',
  'Merge cards into one grid',
]) {
  test(`a subject outside the list fails and is named: ${subject}`, () => {
    const subjects = [subject];

    const verdict = verdictOn(subjects);

    assert.equal(verdict.passed, false);
    assert.ok(verdict.message.includes(subject));
  });
}

for (const subject of [
  'Revert "feat: Offer a tap-to-play walkthrough video"',
  'fixup! feat: Offer a tap-to-play walkthrough video',
  'squash! feat: Offer a tap-to-play walkthrough video',
  'amend! feat: Offer a tap-to-play walkthrough video',
]) {
  test(`a subject git writes itself passes: ${subject}`, () => {
    const subjects = [subject];

    const verdict = verdictOn(subjects);

    assert.equal(verdict.passed, true);
  });
}

test('among several subjects, only the offenders are named', () => {
  const subjects = ['feat: Add a toy', 'chore: Tidy up', 'fix: Mend the toy'];

  const verdict = verdictOn(subjects);

  assert.equal(verdict.passed, false);
  assert.ok(verdict.message.includes('chore: Tidy up'));
  assert.ok(!verdict.message.includes('feat: Add a toy'));
  assert.ok(!verdict.message.includes('fix: Mend the toy'));
});

test('a failure names every allowed prefix', () => {
  const subjects = ['Add a toy'];

  const verdict = verdictOn(subjects);

  assert.ok(verdict.message.includes('feat, fix, clean, test, doc, content, ci, ai-tooling'));
});

test('no subjects at all fails, since reading the commits must have gone wrong', () => {
  const verdict = verdictOn([]);

  assert.equal(verdict.passed, false);
  assert.ok(verdict.message.includes('No commit subjects'));
});
