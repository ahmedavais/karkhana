# pull-request-review Specification

## Purpose
How a pull request's risk is set from what it changes, how deeply it is reviewed for that risk, what keeps it from
merging, and what its description must say.

## Requirements

### Requirement: Every pull request carries a risk label from what it changes
Each pull request SHALL carry exactly one of `risk: low`, `risk: medium` or `risk: high`, set from the paths it
changes: high when any changed file matches karkhana's high-risk defaults or a glob in the project's
`.github/risk-paths` as it stands on the base branch, low when every changed file is prose, content, an image or
OpenSpec material, and medium otherwise. Changing `.github/risk-paths` is itself high. The label SHALL only be raised,
never lowered, whether it was set by a push or by hand.

#### Scenario: A pull request that changes a workflow
- **WHEN** a pull request changes a file under `.github/workflows/`
- **THEN** it is labeled `risk: high`

#### Scenario: A pull request that changes only docs
- **WHEN** every file a pull request changes is Markdown
- **THEN** it is labeled `risk: low`

#### Scenario: A project's own sensitive path
- **WHEN** a project lists `src/auth/**` in `.github/risk-paths` and a pull request changes `src/auth/session.ts`
- **THEN** it is labeled `risk: high`

#### Scenario: A pull request drops its own risky path
- **WHEN** main's `.github/risk-paths` lists `src/auth/**`, and a pull request removes that line and changes
  `src/auth/session.ts`
- **THEN** it is labeled `risk: high`

#### Scenario: A push removes the risky file
- **WHEN** a pull request labeled `risk: high` gets a push after which it no longer changes any high-risk path
- **THEN** it stays `risk: high`

#### Scenario: Ahmed raises the label
- **WHEN** Ahmed changes a pull request's label from `risk: medium` to `risk: high` and then pushes a docs-only commit
- **THEN** it stays `risk: high`

### Requirement: Review depth follows the risk label
The adversarial review SHALL run on Opus for a `risk: high` pull request and on Sonnet otherwise. A `risk: high` pull
request SHALL also get a security review with its own brief, on Opus, posting findings the same way.

#### Scenario: A high-risk pull request
- **WHEN** a review is requested on a pull request labeled `risk: high`
- **THEN** the adversarial review runs on Opus, followed by the security review on Opus

#### Scenario: A medium-risk pull request
- **WHEN** a review is requested on a pull request labeled `risk: medium`
- **THEN** only the adversarial review runs, on Sonnet

#### Scenario: A routine dependency update that is high risk
- **WHEN** Renovate opens a pull request that changes only a manifest and a lock file, and it is labeled `risk: high`
- **THEN** it is reviewed like any high-risk pull request instead of being skipped as routine

### Requirement: A review always ends in a verdict
Each review pass SHALL end with a summary comment that names its pass and starts with its number of findings, or says
`No findings.` A pass that posts no such comment SHALL fail its job.

#### Scenario: A pass that posts nothing
- **WHEN** Claude's run ends without posting a summary comment
- **THEN** the review job fails

#### Scenario: A clean pass
- **WHEN** Claude posts `Adversarial review: No findings.`
- **THEN** the pass succeeds

### Requirement: Findings must be resolved before merging
Each finding SHALL be posted as an inline comment on the line it concerns, and a project following this policy SHALL
require every review thread to be resolved before a pull request merges.

#### Scenario: An open finding
- **WHEN** a pull request has one unresolved finding thread and every required check passes
- **THEN** it cannot merge, by hand or by automerge

#### Scenario: A finding resolved with a reason
- **WHEN** the author replies why a finding doesn't apply and resolves its thread
- **THEN** that thread no longer blocks the merge

### Requirement: Reviews converge
A review SHALL NOT repeat a finding already posted on the pull request, and every round SHALL review the whole pull
request. Rounds SHALL be counted by adversarial passes only, not security passes. When the third round still has
findings, its summary SHALL ask the author to step back and reconsider the approach.

#### Scenario: A second review after a partial fix
- **WHEN** a finding from the first review is still unresolved at the second review
- **THEN** the second review doesn't post it again

#### Scenario: A third round with findings
- **WHEN** the third adversarial pass on a pull request finds a problem
- **THEN** its summary asks the author to reconsider the approach

#### Scenario: Forged earlier rounds
- **WHEN** a workflow the pull request adds posts two comments shaped like adversarial summaries, then a review is
  requested
- **THEN** the review still reads the whole pull request

#### Scenario: A high-risk pull request's second request
- **WHEN** a `risk: high` pull request had one review with both passes, and a second review is requested
- **THEN** the adversarial pass counts it as round two and reviews the whole diff

### Requirement: The review follows the project's REVIEW.md
When a project has `REVIEW.md` at its root, the review SHALL read it after `AGENTS.md` and follow it.

#### Scenario: A path to skip
- **WHEN** `REVIEW.md` says to skip generated files under `dist/` and a pull request changes one
- **THEN** the review posts no finding on that file

### Requirement: A pull request says how it was tested, its risk and how to revert it
A pull request opened by a person or an agent SHALL fail a check unless its body has the sections Testing, Risk and
How to revert, each with text. Pull requests opened by bots SHALL pass without checking. Editing the body SHALL re-run
the check without cancelling a run for a pushed commit.

#### Scenario: A body without How to revert
- **WHEN** an agent opens a pull request whose body has Testing and Risk but no How to revert
- **THEN** the check fails naming the missing section

#### Scenario: A Renovate pull request
- **WHEN** Renovate opens a pull request
- **THEN** the check passes without reading the body

#### Scenario: A body fixed by editing
- **WHEN** the author adds the missing section by editing the body
- **THEN** the check runs again and passes, and no run on the head commit ends cancelled
