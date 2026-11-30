const REVIEWED_HEAD = /^Reviewed ([0-9a-f]{40})\s*$/m;

export function reviewRound({ comments, pass, bot }) {
  const summaries = comments.filter(({ author, body }) => author === bot && body.startsWith(`${pass}: `));
  return {
    round: summaries.length + 1,
    previousHead: summaries.at(-1)?.body.match(REVIEWED_HEAD)?.[1],
  };
}
