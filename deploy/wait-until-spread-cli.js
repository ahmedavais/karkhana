import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as pauseFor } from 'node:timers/promises';
import { hasSpread } from './spreading.js';

const { ROUND_SECONDS = '10', QUIET_ROUNDS = '12', MOST_ROUNDS = '60' } = process.env;
const PATIENCE_MS = 10_000;

const [release, list] = process.argv.slice(2);
const files = readFileSync(list, 'utf8').split('\n').filter(Boolean);
const site = addressIn(readFileSync(join(release, 'sitemap-index.xml'), 'utf8'));

function addressIn(sitemap) {
  return new URL(sitemap.match(/<loc>([^<]+)<\/loc>/)[1]).origin;
}

async function isServed(file) {
  try {
    const answer = await fetch(`${site}${file}`, { method: 'HEAD', signal: AbortSignal.timeout(PATIENCE_MS) });
    return answer.status === 200;
  } catch {
    return false;
  }
}

async function missing() {
  const served = await Promise.all(files.map(isServed));
  const notThere = files.filter((_, at) => !served[at]);
  if (notThere.length > 0) console.log(`Not there yet: ${notThere.join(' ')}`);
  return notThere;
}

const spread = await hasSpread({
  missing,
  pause: () => pauseFor(Number(ROUND_SECONDS) * 1000),
  quietRounds: Number(QUIET_ROUNDS),
  mostRounds: Number(MOST_ROUNDS),
});

if (spread) console.log(`${site} keeps serving all ${files.length} new files`);
else {
  console.log(`::error::${site} doesn't serve every new file reliably, so its pages are still on the previous release. Run the deploy again.`);
  process.exitCode = 1;
}
