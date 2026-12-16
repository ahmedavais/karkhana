import { readFileSync } from 'node:fs';
import { verdictOn } from './commit-subjects.js';

const STANDARD_INPUT = 0;

const subjects = readFileSync(STANDARD_INPUT, 'utf8')
  .split('\n')
  .filter((line) => line.trim() !== '');
const verdict = verdictOn(subjects);

if (!verdict.passed) {
  const [headline, ...details] = verdict.message.split('\n');
  console.log(`::error::${headline}`);
  for (const line of details) console.log(line);
  process.exit(1);
}
console.log(verdict.message);
