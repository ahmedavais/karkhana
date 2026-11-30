const COUNT = /^(No (new )?findings\.|\d+ (new )?findings?\b)/;

function isVerdictOf(pass, body) {
  const prefix = `${pass}: `;
  return body.startsWith(prefix) && COUNT.test(body.slice(prefix.length));
}

export function hasVerdict({ comments, pass, since, bot }) {
  return comments.some(
    ({ author, body, createdAt }) =>
      author === bot && Date.parse(createdAt) >= Date.parse(since) && isVerdictOf(pass, body),
  );
}
