import { appendFileSync, readFileSync } from 'node:fs';
import { liveRelease } from './live-release.js';

const [version, { artifacts }] = process.argv.slice(2).map((file) => JSON.parse(readFileSync(file, 'utf8')));
const live = liveRelease(version, artifacts);

if (live) {
  console.log(`The live release came from run ${live.run}`);
  appendFileSync(process.env.GITHUB_OUTPUT, `artifact=${live.artifact}\nrun=${live.run}\n`);
} else {
  console.log('No kept build of what is live, so this one deploys in a single step');
}
