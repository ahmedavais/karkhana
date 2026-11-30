# Design

## Context

`adversarial-review.yml` runs Claude Code on a pull request from the project's own branches, with the brief from
karkhana's main checked out in `.karkhana`. It skips routine Renovate updates, retries once on a transient error and
fails on a usage limit. Callers request a review on opened, ready for review and the `review-requested` label; karkhana
also reviews every push. The review is never a required check, because it fails whenever the Pro weekly limit runs
out, and its comments never block a merge.

Every project's ruleset requires a pull request and its deterministic checks, with no bypass. Agents push as Ahmed, so
GitHub sees him as the author of their pull requests and won't let him approve them: required approvals can't be the
human gate. Ahmed merging is the gate.

```mermaid
flowchart LR
  PR[Pull request] --> Tier[risk-tier job<br/>label from changed paths]
  PR --> Body[body check<br/>Testing, Risk, How to revert]
  Tier --> Review[adversarial review]
  Review -->|low, medium| Sonnet[Sonnet pass]
  Review -->|high| Opus[Opus pass]
  Opus --> Security[security pass<br/>Opus, own brief]
  Sonnet --> Threads[inline threads + summary]
  Security --> Threads
  Threads --> Ruleset[ruleset: every thread resolved]
```

## Goals / Non-Goals

**Goals:**
- A pull request's risk is set by what it changes, visible on the pull request, and only ever raised
- Review depth follows that risk, and high risk gets a separate security review
- A finding a review posts can't be ignored on the way to merging, and a review that ends without a verdict is red
  rather than looking clean
- Each pull request says how it was tested, what could break and how to undo it

**Non-Goals:**
- Letting agents' pull requests merge themselves. That waits for weeks of evidence that reverts don't rise, and is a
  story of its own
- Making the review a required check: it would block every merge whenever the weekly limit runs out
- Required approvals, CODEOWNERS and dismissing stale approvals: with one human who is also the author of record,
  GitHub can't enforce them
- A merge queue, feature flags and staged rollouts
- Scoring the reviewer against past misses and weekly human-effort numbers: their cases come from private repos, so
  they live in Ahmed's private factory docs

## Decisions

### The tier travels as a label

A reusable `risk-tier.yml` job runs `review/risk-tier-cli.js` from karkhana's main on opened, synchronize, reopened and
ready for review, and sets one of three labels. The review and any later merge rule read the label, so they can't
disagree about a pull request's tier, and Ahmed sees it and can raise it by hand. Ahmed chose this on 2026-11-30.

The script only raises: if the pull request already has a higher label, it keeps it. A push that touches a high-risk
path raises a medium pull request to high; a later push that removes that path doesn't lower it.

Rejected: each workflow computing the tier from changed paths itself, since two workflows could disagree and nobody
could see or override the tier; karkhana defaults alone, since a project's own sensitive paths couldn't count as high.

### Path rules: tested defaults plus a project file

`review/risk-tier.js` decides the tier from the list of changed files. Defaults:

- High: `.github/workflows/**`, `.github/actions/**`, deploy and hosting config (`wrangler.*`, `netlify.toml`,
  `vercel.json`, `Dockerfile`), install and release scripts, files whose names say auth, secret, token, billing or
  payment, `.claude/settings.json`, `renovate.json` and `default.json`, `.github/risk-paths` itself, every file in
  karkhana itself
- Low: Markdown and other prose, content collections, images, and the `openspec/` folder, when every changed file is
  one of these
- Medium: everything else

A project adds high-risk globs in `.github/risk-paths`, one per line. It can only add to high; it can't make a default
high path lower. The highest tier any changed file reaches is the pull request's tier.

The CLI reads `.github/risk-paths` from the base branch, not from the pull request, the way the review reads its brief
from karkhana's main. Otherwise a pull request could drop `src/auth/**` from the file and edit `src/auth/session.ts` in
the same push and come out medium. A pull request that changes the file is high anyway, since the file is a default
high path, and its new globs count from the next pull request on.

### The review reads the label

The review job waits for the tier: it runs the tier CLI itself before reviewing, with the same raise-only rule, rather
than racing the separate job on `opened`. It passes `--model opus` on high and leaves the action's default, Sonnet, on
low and medium. A routine Renovate update keeps skipping the review unless it is high. In a project its manifests and lock files are
medium at most, so the skip holds; in karkhana every file is high, so karkhana's own updates, which reach every
project at `@main`, get the Opus review and the security pass.

### The security pass is a second step in the same job

On high, after the adversarial pass, the job runs Claude again on Opus with `briefs/security-review.md`: secrets and
private data, injection through workflow expressions and untrusted input, token permissions, supply chain (pinned
actions, new dependencies, install scripts), and auth or payment logic. It shares the checkout, token, retry and
usage-limit policy with the first pass, and posts its findings the same way. Ahmed chose this on 2026-11-30.

Rejected: Anthropic's `claude-code-security-review` action, which requires an `ANTHROPIC_API_KEY` (its `action.yml`
errors without one): a second bill and secret in every project, outside the retry and summary rules. Also rejected:
folding security into the adversarial brief, which spreads one pass thinner over both jobs.

Running Claude with a retry is already a pair of steps tied by a YAML anchor. The second pass would copy the pair, so a
composite action `.github/actions/run-claude` takes the brief and model and holds the attempt, the error check and the
retry. Both passes call it.

### Findings block through the ruleset

Each finding is an inline comment, which is a review thread. A project's ruleset sets
`required_review_thread_resolution`, so the pull request can't merge with an open thread. Fixing it and resolving the
thread, or resolving it with a reply saying why it doesn't apply, clears it. Renovate's automerge goes through the
same rule, so a reviewed update with a finding waits for Ahmed. Ahmed chose this on 2026-11-30.

### The summary is the verdict

After each pass, `review/review-summary-cli.js` looks for a comment from the review's bot posted since the pass
started that names its pass and begins with a count: `Adversarial review: No findings.` or `Security review: 2
findings.` Without one, the job fails, so a run that ended early or posted nothing is red.

The review isn't a required check, so this makes a silent review visible, not blocking. A pull request merged with no
review requested, or while the weekly limit is used up, has no findings to block it. Ahmed's merge is the gate for
those; any later rule that lets a pull request merge itself must require a passing verdict on its head commit.

### Round limits live in the brief

The brief tells Claude to read the review comments already on the pull request and not repeat them. A round is one
adversarial pass, counted from the `Adversarial review:` summaries already posted; the security pass doesn't count, so
a high-risk pull request's rounds match a medium one's. When the third round still has findings, its summary asks the
author to step back and reconsider the approach. Callers already review only on request, so a round is a deliberate
request rather than every push.

Every round reviews the whole pull request. The first plan narrowed round three on to the commits since the previous
summary, and three tries at it each left a hole: the model with git could write files through `--output`, commit
dates are the author's to set, and wherever the last reviewed commit was kept, a workflow the pull request adds posts
as `github-actions[bot]` too and could forge earlier rounds, shrinking its own review. Nothing a review writes to a
pull request is out of that pull request's reach. Ahmed chose to drop narrowing on 2026-11-30; a forged summary now
brings the step-back note early at most. Later rounds on a large pull request cost more, and rounds are on request.

### REVIEW.md

When a project has `REVIEW.md` at its root, the brief reads it after `AGENTS.md`. It holds what review needs and
AGENTS.md doesn't: what failure looks like in this project, paths to skip, a cap on nits, and findings that kept
coming back. The README describes it; a project starts one when a finding repeats.

### The body check

`review/pull-request-body.js` passes a body with `## Testing`, `## Risk` and `## How to revert` headings, each with
text under it. `pull-request-body.yml` runs it on opened, edited, synchronize and reopened. Pull requests opened by bots
(Renovate, GitHub Apps) pass without checking: their bodies are generated. An `edited`
run gets its own concurrency group and never cancels or is cancelled: Renovate edits its body right after each push,
and Renovate reads a cancelled run on the head commit as pending, so the update would never merge itself.

### One-step revert

`gh pr revert <number>` opens a pull request that undoes a merged one. The README names it, and the body template's How
to revert section defaults to it. A revert goes through the same checks; its tier comes from its paths like any other
pull request.

## Risks / Trade-offs

- Blocking on threads adds a click per false finding. The brief already drops style and low-confidence findings; if
  noise rises, the reviewer evals in Ahmed's private factory docs are where it gets measured and cut
- A finding on a Renovate update stops it merging itself until Ahmed resolves it. That's the intent for updates the
  review reads, and routine ones still skip review
- Opus and the security pass cost Pro usage. High-risk pull requests are a small share; the label makes the share
  countable after the first week
- The tier comes from paths, so a dangerous change in a medium path stays medium. Ahmed or the reviewer can raise the
  label, and a project can add the path to `.github/risk-paths`
- The review and the tier job both run the tier CLI. Raise-only makes their order not matter
- The body check reads common Markdown (headings, fences, comments) without a parser, since its CLI runs without
  `npm ci`. It catches a forgotten section; a body shaped to fool it, such as a `<!--` inside inline code before a
  fence, can pass. The review still reads every body
- The verdict check proves a summary appeared, not that the review wrote it: a workflow the pull request adds can
  post a summary as `github-actions[bot]` after a pass starts and satisfy that pass's check (raised by the review of
  #71, shown with plant #77's forged comments). The review isn't a required check, so today this only hides a silent
  review. Any rule that lets a pull request merge itself must not rest on this check alone
