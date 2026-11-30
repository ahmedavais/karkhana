import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reviewRound } from './review-rounds.js';

const BOT = 'github-actions[bot]';
const FIRST = 'a'.repeat(40);
const SECOND = 'b'.repeat(40);

function summary(body, author = BOT) {
  return { author, body };
}

function round(comments) {
  return reviewRound({ comments, pass: 'Adversarial review', bot: BOT });
}

test('a pull request with no earlier summary is in round one with nothing reviewed before', () => {
  assert.deepEqual(round([]), { round: 1, previousHead: undefined });
});

test("the round follows the bot's earlier summaries of the same pass", () => {
  const comments = [
    summary(`Adversarial review: 1 finding. Most serious: x.\n\nReviewed ${FIRST}`),
    summary('Security review: No findings.'),
    summary(`Adversarial review: No findings.\n\nReviewed ${SECOND}`),
  ];

  assert.deepEqual(round(comments), { round: 3, previousHead: SECOND });
});

test('a summary posted by anyone but the bot is not a round', () => {
  const comments = [summary(`Adversarial review: No findings.\n\nReviewed ${FIRST}`, 'ahmedavais')];

  assert.deepEqual(round(comments), { round: 1, previousHead: undefined });
});

test('a summary without a reviewed commit counts as a round with no known head', () => {
  assert.deepEqual(round([summary('Adversarial review: No findings.')]), { round: 2, previousHead: undefined });
});

test('only a full commit hash counts as the reviewed head', () => {
  assert.deepEqual(round([summary('Adversarial review: No findings.\n\nReviewed abc123')]), {
    round: 2,
    previousHead: undefined,
  });
});
