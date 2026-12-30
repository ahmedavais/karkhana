import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasSpread } from './spreading.js';

function site(...rounds) {
  let asked = 0;
  let pauses = 0;
  return {
    missing: async () => rounds[Math.min(asked++, rounds.length - 1)],
    pause: async () => void pauses++,
    get asked() {
      return asked;
    },
    get pauses() {
      return pauses;
    },
  };
}

test('files have spread once enough rounds in a row find them all', async () => {
  const live = site([]);

  assert.equal(await hasSpread({ missing: live.missing, pause: live.pause, quietRounds: 3, mostRounds: 10 }), true);
  assert.equal(live.asked, 3);
  assert.equal(live.pauses, 2);
});

test('one missing file starts the count again', async () => {
  const live = site([], [], ['/_astro/toy.js'], []);

  assert.equal(await hasSpread({ missing: live.missing, pause: live.pause, quietRounds: 3, mostRounds: 10 }), true);
  assert.equal(live.asked, 6);
});

test('files that never settle have not spread', async () => {
  const live = site(['/_astro/toy.js']);

  assert.equal(await hasSpread({ missing: live.missing, pause: live.pause, quietRounds: 3, mostRounds: 5 }), false);
  assert.equal(live.asked, 5);
});
