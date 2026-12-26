import { COMMIT_PREFIXES, startsWithCommitPrefix } from './pull-request-title.js';

if (process.env.PR_AUTHOR_TYPE === 'Bot') {
  console.log('Not checked: opened by a bot, whose title is generated');
  process.exit(0);
}

if (!startsWithCommitPrefix(process.env.PR_TITLE)) {
  console.log("::error::The pull request title doesn't start with a commit prefix");
  console.log('A squash merge makes the title the commit on main. Start it with the one prefix that names why the change exists:');
  for (const { prefix, means } of COMMIT_PREFIXES) console.log(`  ${prefix}: ${means}`);
  process.exit(1);
}
console.log('The pull request title starts with a commit prefix');
