## Why

Every pull request gets the same review today: one Sonnet pass whose findings are comments that never block a merge.
A typo fix and a change to a deploy workflow get the same depth, nobody checks security on its own, and a review that
ends without its summary looks the same as a clean one. Agents write most pull requests, and the long-term aim is to
let low-risk ones merge themselves. That needs a reviewer whose findings count, review depth that follows the risk of
the change, and a record of what each pull request claims about testing, risk and reverting.

Anthropic's account of its own code review (claude.dev, "Solving code review at Anthropic", 2026-10-15) lays out this
path: risk tiers set from the change, deeper review where a missed bug costs most, a separate security review,
findings that must be resolved, a per-repo REVIEW.md, and a cap on review rounds.

## What Changes

- A shared workflow labels every pull request `risk: low`, `risk: medium` or `risk: high` from the paths it changes.
  karkhana holds tested default path rules, and a project can name more high-risk paths in its own file. The label
  only goes up: a push can raise it, and a label Ahmed raises by hand stays
- The adversarial review reads the label: Sonnet on low and medium, Opus on high
- High-risk pull requests also get a security review: a second step in the same review job, with its own brief, on
  Opus
- Findings are inline threads, and a project's ruleset requires every thread resolved before merging, so a finding is
  fixed or closed with a reason. The review job fails when Claude posts no summary comment. The review stays
  optional, so a pull request merged with no review has nothing to block it; Ahmed's merge covers that
- The brief reads a project's `REVIEW.md` when there is one, doesn't repeat findings already posted, counts rounds by
  adversarial passes, reviews only the commits since its previous summary from the third round on, and asks the
  author to step back after three rounds with findings
- A check fails a pull request whose body lacks the sections Testing, Risk and How to revert. Bots' pull requests are
  exempt
- The README documents `gh pr revert` as the one-step revert, and the caller template gains the tier job, the body
  check and the ruleset setting

## Capabilities

### New Capabilities

- `pull-request-review`: how a pull request's risk is set, how deeply it is reviewed, what blocks its merge, and what
  its body must say

### Modified Capabilities

## Impact

- `.github/workflows/adversarial-review.yml`, reaching every project at `@main` once merged
- New reusable workflows for the risk tier and the body check, their scripts in `review/`, and a new brief in
  `briefs/security-review.md`
- `briefs/adversarial-review.md`
- karkhana's own ruleset and caller workflows
- `README.md` and `AGENTS.md`
- Pro usage: Opus and the security step run only on high-risk pull requests

## Related context documents

- `openspec/changes/review-on-request/design.md`: when callers request a review, which the round limits build on
- `briefs/adversarial-review.md`: the brief this change extends
