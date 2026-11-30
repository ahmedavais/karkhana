# Tasks

## One way to run Claude with a retry

- [ ] Move the attempt, the error check and the retry out of `adversarial-review.yml` into a composite action
  `.github/actions/run-claude` that takes the brief and the model. The review calls it once, with no change in
  behavior. Verify: `npm test` and actionlint pass; on this pull request the review runs, posts its summary, and a
  transient error still retries (existing `review-error` tests); the PR's checks and review pass; merged

## Risk label

- [ ] Write `review/risk-tier.js` test-first: changed paths plus the base branch's `.github/risk-paths` give low,
  medium or high, using the defaults in design.md; a project glob only adds to high; changing `.github/risk-paths` is
  high; the result never goes below a current label
- [ ] Write `review/risk-tier-cli.js` test-first against a real temporary file list: it reads the changed files and the
  current labels, reads `.github/risk-paths` from the base branch, prints the tier and sets the label, raising only.
  Verify: a fixture repo whose pull request drops a glob from `.github/risk-paths` and edits a file it matched comes
  out high
- [ ] Add the reusable `.github/workflows/risk-tier.yml` and call it from karkhana's own CI. Document the defaults and
  `.github/risk-paths` in `README.md` and `AGENTS.md`. Verify: a planted pull request changing only a Markdown file
  gets `risk: low`; a push adding a workflow change raises it to `risk: high`; a push removing that change leaves it
  high; the PR's checks and review pass; merged

## Review by risk

- [ ] Have the review run the tier CLI first, pass `--model opus` on high, and stop skipping routine updates that are
  high. Verify: a planted docs-only pull request reviews on Sonnet and a planted workflow change reviews on Opus, both
  read from the run's log; the routine-update tests gain a high case that is reviewed; merged
- [ ] Write `briefs/security-review.md` and run it as a second pass on high through `run-claude`. Verify: a planted
  workflow that echoes `${{ github.event.pull_request.title }}` into a shell gets a security finding on its line;
  the same plant on a pull request labeled medium gets no security pass; merged

## Verdicts and convergence

- [ ] Write `review/review-summary.js` and its CLI test-first: given the comments posted since a pass started, pass
  when one from the review's bot names the pass and starts with a count or `No findings.`, fail otherwise. Run it
  after each pass. Verify: fixtures with no comment, a comment from another author, a comment without a count and the
  other pass's summary all fail; a live run posts its summary and passes; merged
- [ ] Extend `briefs/adversarial-review.md`: read `REVIEW.md` after `AGENTS.md`, don't repeat findings already posted,
  count rounds by `Adversarial review:` summaries only, review only commits since the previous summary from the third
  round on, and ask the author to step back when the third round has findings. Describe `REVIEW.md` in the README.
  Verify: on a planted pull request with one finding left unresolved, a second requested review doesn't repeat it; a
  high-risk plant's second request reviews the whole diff; merged

## Pull request body

- [ ] Write `review/pull-request-body.js` test-first: a body passes with Testing, Risk and How to revert headings that
  each have text; it names every missing or empty section
- [ ] Add the reusable `.github/workflows/pull-request-body.yml`: bots pass unchecked, and an `edited` run gets its own
  concurrency group. Verify: a planted body without How to revert fails naming it; editing the body to add it passes
  with no cancelled run on the head commit; a Renovate pull request passes; merged

## karkhana adopts it

- [ ] Add the body check to karkhana's CI, require it and thread resolution in karkhana's ruleset, and update the
  README caller template with the tier job, the body check, the ruleset setting and `gh pr revert`. Verify: the ruleset
  lists the new check and `required_review_thread_resolution: true`; a planted pull request with an open finding
  thread can't merge while its checks pass; resolving the thread lets it merge; merged
- [ ] Record the rollout to the projects in Ahmed's private factory docs, not here. Verify: they link this change
