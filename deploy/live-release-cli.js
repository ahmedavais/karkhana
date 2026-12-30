import { appendFileSync, readFileSync } from 'node:fs';
import { liveRelease } from './live-release.js';

const { artifacts } = JSON.parse(readFileSync(0, 'utf8'));
const live = liveRelease(artifacts);

if (live) {
  console.log(`The live release came from run ${live.run}`);
  appendFileSync(process.env.GITHUB_OUTPUT, `artifact=${live.artifact}\nrun=${live.run}\n`);
} else {
  console.log('No kept release to go from, so this one deploys in a single step');
}
