# Tasks

## One way to run Claude with a retry

- [x] Move the attempt, the error check and the retry out of `adversarial-review.yml` into a composite action
  `.github/actions/run-claude` that takes the brief and the model. The review calls it once, with no change in
  behavior. Verify: `npm test` and actionlint pass; on this pull request the review runs, posts its summary, and a
  transient error still retries (existing `review-error` tests); the PR's checks and review pass; merged. Result:
  #64 merged on 2026-11-30. Its first self-test run failed to load the action, since action metadata doesn't allow YAML
  anchors; spelled out, the review ran through the action and posted its summary

## Risk label

- [x] Write `review/risk-tier.js` test-first: changed paths plus the base branch's `.github/risk-paths` give low,
  medium or high, using the defaults in design.md; a project glob only adds to high; changing `.github/risk-paths` is
  high; the result never goes below a current label. Result: 33 tests. A sensitive word counts only as its own part of
  a name, after `Author.astro` came out high in a first draft
- [x] Write `review/risk-tier-cli.js` test-first against a real temporary git repository: it reads the changed files
  and the current labels, reads `.github/risk-paths` from the base branch and prints the tier; the workflow sets the
  label. Verify: the tests fail on a version that reads the checkout's copy. Result: 7 tests. Emptying the file can't
  tell the two reads apart, since changing the file is high anyway; a path main added after the pull request branched
  does, and failed the mutant that read the checkout's copy
- [x] Add the reusable `.github/workflows/risk-tier.yml`. Document the defaults and `.github/risk-paths` in `README.md`
  and `AGENTS.md`. Verify: a planted pull request changing only a Markdown file gets `risk: low`; a push adding a
  workflow change raises it to `risk: high`; a push removing that change leaves it high; the PR's checks and review
  pass; merged. Result on 2026-11-30, through a temporary commit pointing the job at this branch: planted #65 got
  `risk: low`, then `risk: high` after a workflow change, and stayed `risk: high` once the change was removed. karkhana's
  own CI calls the job from the next group, once main has the CLI it runs. #66 merged on 2026-11-30

## Review by risk

- [x] Call `risk-tier.yml` from karkhana's own CI. Have the review run the tier CLI first, pass `--model opus` on high, and stop skipping routine updates that are
  high. Verify: a planted docs-only pull request reviews on Sonnet and a planted workflow change reviews on Opus, both
  read from the run's log; the routine-update tests gain a high case that is reviewed; merged. Result on 2026-11-30,
  through a temporary commit pointing the review at this branch: docs-only plant #68 ran `claude-sonnet-5-5` with the
  adversarial brief alone and found nothing; workflow plant #67 ran `claude-opus-5-5` for both briefs. 108 tests
- [x] Write `briefs/security-review.md` and run it as a second pass on high through `run-claude`. Verify: a planted
  workflow that echoes `${{ github.event.pull_request.title }}` into a shell gets a security finding on its line;
  the same plant on a pull request labeled medium gets no security pass; merged. Result: on #67 the security pass
  posted `Security review: 1 finding` for the title injection at `greet.yml:10`. A workflow is always high, so the
  medium case was the docs plant #68, which ran no security pass. The security pass repeated the injection the
  adversarial pass had already posted on the same line; the convergence task below covers repeats

## Verdicts and convergence

- [x] Write `review/review-summary.js` and its CLI test-first: given the comments posted since a pass started, pass
  when one from the review's bot names the pass and starts with a count or `No findings.`, fail otherwise. Run it
  after each pass. Verify: fixtures with no comment, a comment from another author, a comment without a count and the
  other pass's summary all fail; a live run posts its summary and passes; merged. Result: 8 rule tests and 2 CLI
  tests against real temporary files; live on plant #70 both passes posted named summaries and the check passed
- [x] Extend `briefs/adversarial-review.md`: read `REVIEW.md` after `AGENTS.md`, don't repeat findings already posted,
  count rounds by `Adversarial review:` summaries only, review only commits since the previous summary from the third
  round on, and ask the author to step back when the third round has findings. Describe `REVIEW.md` in the README.
  Verify: on a planted pull request with one finding left unresolved, a second requested review doesn't repeat it; a
  high-risk plant's second request reviews the whole diff; merged. Result on 2026-11-30, plant #70 (high, both
  passes): round one posted the title injection once, and the security pass named it as already posted instead of
  repeating it. After a push renaming the workflow, round two of both passes said "Round 2", posted no new inline
  finding, and the plant kept its single thread. The briefs read inline findings through
  `gh api repos/<repo>/pulls/<number>/comments`, which `run-claude` allows for that pull request only, since
  `gh pr view --comments` shows summaries but not inline comments. #71's review then found three gaps: rounds and
  repeats trusted any commenter, the listing stopped at 30 findings, and round three had no way to see a commit range.
  The briefs now trust only `github-actions[bot]`, read with `gh api --paginate`, and may run `git log` and `git diff`.
  Plant #73 (medium, one pass) then ran three rounds with a new bug per push: each round posted only the new bug,
  named the earlier ones as already posted, and round three ended "This is round 3 with findings. Step back and
  reconsider the approach before another round." The run log doesn't show Claude's own commands, so whether round
  three read `git diff` rather than the whole diff is inferred from its findings, not seen. The next review showed
  `git log` and `git diff` can write files through `--output`, and that `--until` trusts dates the author sets. So
  Claude lost its git commands: `review/review-rounds.js` counts the bot's summaries, each summary ends with
  `Reviewed <head>`, and from round three on the workflow writes the diff since that commit to a file Claude reads.
  Plant #75 then ran rounds one to three, with the workflow log reading "Round 3, reviewing only the changes since
  0a75b7e"; rounds two and three failed their verdict on "1 new finding", which the check now accepts, along with
  "No new findings.", and the briefs spell out the count. A re-run as round five passed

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
