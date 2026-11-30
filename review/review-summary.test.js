import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasVerdict } from './review-summary.js';

const STARTED = '2026-11-30T21:00:00Z';
const BOT = 'github-actions[bot]';

function comment(changes = {}) {
  return { author: BOT, body: 'Adversarial review: No findings.', createdAt: '2026-11-30T21:05:00Z', ...changes };
}

function verdict(comments) {
  return hasVerdict({ comments, pass: 'Adversarial review', since: STARTED, bot: BOT });
}

test('a pass that said it found nothing has a verdict', () => {
  assert.equal(verdict([comment()]), true);
});

test('a pass that counted its findings has a verdict', () => {
  assert.equal(verdict([comment({ body: 'Adversarial review: 2 findings. Most serious: the alarm never fires.' })]), true);
  assert.equal(verdict([comment({ body: 'Adversarial review: 1 finding. Most serious: a stale cache.' })]), true);
});

test('a later round that counts only its new findings has a verdict', () => {
  assert.equal(verdict([comment({ body: 'Adversarial review: 1 new finding (the earlier one is already posted).' })]), true);
  assert.equal(verdict([comment({ body: 'Adversarial review: 3 new findings. Most serious: x.' })]), true);
  assert.equal(verdict([comment({ body: 'Adversarial review: No new findings. Nothing was pushed.' })]), true);
});

test('a pass that posted nothing has no verdict', () => {
  assert.equal(verdict([]), false);
});

test('a summary from before the pass started is an earlier verdict, not this one', () => {
  assert.equal(verdict([comment({ createdAt: '2026-11-30T20:59:59Z' })]), false);
});

test('a summary posted by someone else is not the verdict', () => {
  assert.equal(verdict([comment({ author: 'ahmedavais' })]), false);
});

test('a comment without a count is not a verdict', () => {
  assert.equal(verdict([comment({ body: 'Adversarial review: looks fine to me' })]), false);
});

test("the other pass's summary is not this pass's verdict", () => {
  assert.equal(verdict([comment({ body: 'Security review: No findings.' })]), false);
});

test('a verdict among other comments counts', () => {
  const comments = [comment({ body: 'Preview: https://example.test' }), comment()];

  assert.equal(verdict(comments), true);
});
