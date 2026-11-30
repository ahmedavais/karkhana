import { missingSections } from './pull-request-body.js';

if (process.env.PR_AUTHOR_TYPE === 'Bot') {
  console.log('Not checked: opened by a bot, whose body is generated');
  process.exit(0);
}

const missing = missingSections(process.env.PR_BODY);
for (const section of missing) {
  console.log(`::error::The pull request body has no ${section} section with text`);
}
if (missing.length > 0) process.exit(1);
console.log('The pull request body says how it was tested, its risk and how to revert it');
