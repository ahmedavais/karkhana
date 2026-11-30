import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { reviewRound } from './review-rounds.js';

const FIRST_NARROWED_ROUND = 3;

function gitSucceeds(...args) {
  try {
    execFileSync('git', args, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function isAncestorOfHead(commit) {
  return gitSucceeds('cat-file', '-e', `${commit}^{commit}`) && gitSucceeds('merge-base', '--is-ancestor', commit, 'HEAD');
}

const comments = JSON.parse(readFileSync(process.env.COMMENTS_FILE, 'utf8')).map((comment) => ({
  author: comment.user.login,
  body: comment.body,
}));
const { round, previousHead } = reviewRound({ comments, pass: process.env.PASS, bot: process.env.BOT });

const output = [`round=${round}`];
if (round >= FIRST_NARROWED_ROUND && previousHead && isAncestorOfHead(previousHead)) {
  writeFileSync(process.env.DIFF_FILE, execFileSync('git', ['diff', previousHead, 'HEAD'], { encoding: 'utf8' }));
  output.push(`diff=${process.env.DIFF_FILE}`);
}
console.log(`Round ${round}${output.length > 1 ? `, reviewing only the changes since ${previousHead}` : ''}`);
appendFileSync(process.env.GITHUB_OUTPUT, `${output.join('\n')}\n`);
