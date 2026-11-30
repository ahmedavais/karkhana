import { readFileSync } from 'node:fs';
import { hasVerdict } from './review-summary.js';

const comments = JSON.parse(readFileSync(process.env.COMMENTS_FILE, 'utf8')).map((comment) => ({
  author: comment.user.login,
  body: comment.body,
  createdAt: comment.created_at,
}));
const pass = process.env.PASS;

if (!hasVerdict({ comments, pass, since: process.env.SINCE, bot: process.env.BOT })) {
  console.log(`::error::${pass} posted no summary starting "${pass}: " with a count, so its result is unknown`);
  process.exit(1);
}
console.log(`${pass} posted its summary`);
