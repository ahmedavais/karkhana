# karkhana

[![CI](https://github.com/ahmedavais/karkhana/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ahmedavais/karkhana/actions/workflows/ci.yml)

Karkhana means factory. This repo holds the shared parts of the checks and automation that keep my projects
honest: GitHub workflows that each project calls instead of keeping its own copy.

This is my own setup. It's public so my public projects can use it, and it changes whenever they need it to. If
something here is useful to you, copy it into your own repo instead of calling it from here.

Only generic machinery lives here. Anything about a particular project (its URLs, its pages, its checks) stays in
that project and reaches these workflows through its own scripts.

## Watch production

Runs a project's live checks against production. A failed run is the alarm: GitHub emails it.

The project provides `.nvmrc`, `package-lock.json` and an `npm run watch-production` script that fails when
production is wrong. It decides when to watch:

```yaml
name: Watch production

on:
  workflow_run:
    workflows: ["CI / Deploy"]
    types: [completed]
    branches: [main]
  schedule:
    - cron: "23 11 * * *"
  workflow_dispatch:

permissions:
  contents: read

jobs:
  watch:
    if: github.event_name != 'workflow_run' || github.event.workflow_run.conclusion == 'success'
    uses: ahmedavais/karkhana/.github/workflows/watch-production.yml@main
```

A project with more than one kind of alarm can split its checks into separate workflows, so the email's subject says
which kind failed. Each one names its npm script, and the workflow's `name` becomes the subject:

```yaml
    uses: ahmedavais/karkhana/.github/workflows/watch-production.yml@main
    with:
      script: watch-catalog
```

## Adversarial review

Claude Code reviews a non-draft pull request from the project's own branches when it opens, becomes ready for
review, or receives the `review-requested` label. A new push or reopening does not request another review, except on
Renovate's pull requests: those merge themselves, so nobody is there to ask for one. Don't add the label to one of
them, since it cancels the push's review, and the cancelled run keeps Renovate from merging. On any other, remove
and reapply the label to review the current head again. Create the label in the repository before using it.
Claude assumes there is a real problem and looks for it. It posts inline comments and one summary comment that starts
`Adversarial review:` with its count of findings, or `Adversarial review: No findings.` If no such comment appears
after the run, the job fails, so a review that stopped early never looks like a clean one
(`review/review-summary.js`). It only comments, but each finding is a thread, so a project whose ruleset requires
conversation resolution can't merge until every finding is fixed or resolved with a reason (see Adopting review by
risk).
It reads earlier reviews' comments and never posts a finding twice, but every round reviews the whole pull request,
and a summary says how many earlier findings still stand, so a later round never looks clean while one is open.
Each `Adversarial review:` summary is a round, and a third round with findings asks the author to step back and
reconsider the approach. Reviews don't narrow later rounds to new commits: any workflow a pull request adds posts as
`github-actions[bot]` too, so it could forge earlier rounds and shrink its own review. A forged summary can bring the
step-back note early, and, posted after a pass starts, satisfy that pass's verdict check: the check shows a summary
appeared, not who wrote it.
A project can add `REVIEW.md` at its root, which the review reads after `AGENTS.md`: what failure looks like there
("for docs, it lies"), paths to skip, a cap on nits, and findings that kept coming back. Start one when the same
finding comes up twice.
The review works out the pull request's risk tier first, with the same rules as the risk tier job (see Risk tier). On
`risk: high` it runs on Opus, then runs a second pass on Opus with `briefs/security-review.md`, which looks only for
what an attacker could use: secrets, injection in workflows, token permissions, supply chain, untrusted input, and
auth or payment logic. Low and medium run one pass on the action's default model.
When Claude's run ends in an error rather than a review, the error shows as a warning on the run and the review
tries once more unless the message reports a usage, weekly, session, hourly, or model quota limit. A quota error keeps its warning
and fails without retrying. Setup failures and runs that exhaust their turns also fail without retrying.
It skips a Renovate pull request only when every commit names Renovate as author and GitHub as the signing committer,
and every changed file outside `.github/` is a dependency manifest or lock file (`review/routine-update.js` lists
them): those change versions, not code it can read, and CI judges them. A Renovate pull request that touches a
workflow or any other file, or that someone else pushed a commit to, or that is `risk: high`, is reviewed like any
other. Manifests are trusted
by name, so the skip doesn't read what changed inside one, and someone with write access could still make a commit
through GitHub's API that names Renovate as author; it guards against mistakes, not against the repo's own writers.

The brief lives here, in `briefs/adversarial-review.md`, read from karkhana's main branch, so a pull request can't
rewrite it. The review takes the project's `AGENTS.md` and `REVIEW.md` from the base branch too: the workflow copies
them into `.karkhana-rules/` before Claude runs, following symlinks, and removes every `CLAUDE.md`, `CLAUDE.local.md`
and `.claude/` from the pull request's checkout, which Claude Code would otherwise load as instructions and settings. So
a pull request that edits them can't change what the review looks for or skips. Its edits are still in the diff, and a
loosened rule there is always a finding. The project's `AGENTS.md` supplies its checks and conventions, and karkhana's workflows are
checked out beside the project so the reviewer can see what a calling workflow runs.

The project provides an `AGENTS.md` and a `CLAUDE_CODE_OAUTH_TOKEN` secret, made with `claude setup-token`:

```yaml
name: Adversarial review

on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review, labeled]

permissions:
  contents: read
  pull-requests: write

jobs:
  review:
    if: >-
      github.event.pull_request.draft == false &&
      (github.event.action != 'labeled' || github.event.label.name == 'review-requested') &&
      ((github.event.action != 'synchronize' && github.event.action != 'reopened') ||
       github.event.pull_request.user.login == 'renovate[bot]')
    uses: ahmedavais/karkhana/.github/workflows/adversarial-review.yml@main
    secrets:
      CLAUDE_CODE_OAUTH_TOKEN: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}
```

Event selection lives in this caller file. Updating the reusable workflow does not change an existing caller's
triggers; copy the event types and job condition above when adopting this schedule.

Karkhana's own caller also reviews non-draft PRs on `synchronize` and `reopened`. A push here can change the shared
checks every caller runs at `@main`, so this repository keeps automatic reviews of later commits.

## Risk tier

Labels each pull request `risk: low`, `risk: medium` or `risk: high` from the files it changes, so later checks can
match their depth to the risk. `review/risk-tier.js` holds the rules:

- High: workflows and actions under `.github/`, `.github/risk-paths`, deploy config (`wrangler.*`, `netlify.toml`,
  `vercel.json`, `Dockerfile`), everything under `.claude/` and `.agents/` (settings, rules, skills, agents and commands, which Claude Code and
  Codex load as instructions), `renovate.json`, karkhana's `default.json`, the files the
  reviewer and agents take their rules from (`AGENTS.md`, `CLAUDE.md`, `REVIEW.md`), check config that can switch a
  check off (`.jscpd.json`, `.habit-hooks/`, ESLint config, `vitest*.config.*`, `playwright.config.*`, `pytest.ini`), any path with a
  part named auth, oauth, secret, token, credentials, keychain, billing or payment (`src/auth/`, `api-tokens.json`,
  not `Author.astro`), and scripts named install or release. `package.json` and `pyproject.toml` stay out: Renovate
  changes them every week, and high would give every update an Opus review whose findings block it. A project whose
  manifests don't change that often can list them in `.github/risk-paths`
- Low: when every changed file is prose or an image (`.md`, `.mdx`, `.txt`, `.svg`, `.png` and the like), under a
  `content/` folder, or under `openspec/`
- Medium: everything else

A project adds its own high-risk paths in `.github/risk-paths`, one glob per line, `#` for comments. The job reads the
file from the base branch, so a pull request can't lower its own tier by editing it, and changing the file is high in
itself. A project's globs can only add to high. The label only goes up: a later push that leaves only docs, or a label
Ahmed raised by hand, keeps the higher tier. karkhana's own `.github/risk-paths` is `**`.

```yaml
  risk-tier:
    permissions:
      contents: read
      pull-requests: write
    uses: ahmedavais/karkhana/.github/workflows/risk-tier.yml@main
```

Add it as a job in the project's pull request workflow. It skips pull requests from forks, whose token can't label.

## Pull request body

Fails a pull request whose body lacks a Testing, a Risk and a How to revert section, each a Markdown heading with
text under it (`review/pull-request-body.js`). Headings inside fenced code or a `<!-- -->` comment don't count, nor
does a template's comment left in place as the text. It catches a forgotten section, not a body built to fool it:
without a Markdown parser it can misread rarer shapes, such as a `<!--` inside inline code.
Pull requests opened by bots pass unchecked: Renovate's and a GitHub App's bodies are generated. The usual How to
revert is `gh pr revert <number>`, which opens a pull request undoing a merged one. The check reads the body as it is
when the job runs, not the copy in the event: a push's run can start after a later edit, and the event's copy would
fail it on a body that's already fixed.

The same job fails a pull request whose title doesn't start with a commit prefix: `feat`, `fix`, `clean`, `test`,
`doc`, `content`, `ci` or `ai-tooling`, then a colon, a space and text (`review/pull-request-title.js`). A squash
merge of several commits makes the title the commit on main, where no local commit hook has seen it. A title
`gh pr revert` writes, starting `Revert "`, passes, and so does a bot's. Both steps run, so one failed run names
everything to fix.

A project calls it from a workflow of its own, since its CI doesn't run when a body or title is edited:

```yaml
name: Pull request body

on:
  pull_request:
    types: [opened, edited, synchronize, reopened]

jobs:
  sections:
    permissions:
      contents: read
      pull-requests: read
    uses: ahmedavais/karkhana/.github/workflows/pull-request-body.yml@main
```

Renovate edits its body right after every push, and Renovate reads a cancelled run on the head commit as pending, so
an update would never merge itself. So an `edited` run gets a concurrency group of its own: it never cancels a run
and nothing cancels it. A push still cancels the older push run.

## Adopting review by risk

A project that already calls the adversarial review takes on the rest in one pull request:

- Add the `risk-tier` job (see Risk tier) to the workflow that runs on its pull requests
- Add the body check workflow (see Pull request body)
- Optionally, list its own high-risk paths in `.github/risk-paths`: auth, payment and deploy code
- Optionally, start a `REVIEW.md` once a finding comes back a second time
- In the project's ruleset for main, require the `sections / sections` check and turn on "Require conversation
  resolution before merging" (`required_review_thread_resolution`), so a finding blocks the merge until it's fixed or
  resolved with a reason. Renovate's automerge waits on the same rule

The pull request that adopts it should itself say how it was tested, its risk and how to revert it. The usual revert
is `gh pr revert <number>`.

karkhana follows all of this itself: `.github/workflows/body-check.yml`, the risk tier job in its CI, a
`.github/risk-paths` of `**`, and a ruleset that requires the body check and resolved threads.

## Site pipeline

Verifies a static site on Cloudflare Workers, uploads a preview for each pull request, and deploys main. A pull
request from a branch of the site's own repository gets one comment with its preview URL, updated on each push; a
pull request from a fork gets verify only. A push to main deploys the build verify made in the same run.

The project provides `.nvmrc`, `package-lock.json` with wrangler among its dependencies, a wrangler config and an
`npm run verify` script that checks the site and leaves the build in `dist/`. Wrangler runs from the lock file only:
without it, preview and deploy fail rather than fetch the newest release with the Cloudflare token. Playwright's Chromium is installed before it runs. What verify checks is the
project's to decide: a step added to the script runs in CI with no change here.

It's called as a job named `site`, with the two Cloudflare secrets passed by name rather than `secrets: inherit`, so
karkhana doesn't receive the project's other repository secrets. The caller's `concurrency` cancels a run when a newer one
starts on the same branch, so an older build can't deploy after a newer one; keep it:

```yaml
on:
  push:
    branches: [main]
  pull_request:

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  site:
    permissions:
      actions: read
      contents: read
      pull-requests: write
    uses: ahmedavais/karkhana/.github/workflows/site-pipeline.yml@main
    secrets:
      CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
      CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
```

The caller grants `actions: read` because deploy reads the previous release from an earlier run. Without it GitHub
refuses to start the whole pipeline, pull requests included.

### Deploying in two steps

A new Cloudflare release reaches its locations one by one. In between, one location can serve a new page while another,
still on the old release, answers "not found" for that page's scripts and styles. Deploy avoids it by sending the
files first and the pages second:

```
live pages + live files ──▶ live pages + both ──▶ new pages + both
                            wait until spread
```

- Files are what Astro builds into `_astro/`, whose names change with their content. Pages, redirects and every other
  built file only change in the second step
- The wrangler config comes from the new commit in both steps, so a changed setting goes live with the old pages first.
  When a setting only suits the new pages, or the old pages need the old one, change it in a deploy of its own. The
  two steps are for sites that are only files: a site with Worker code would run its new code against its old pages
- The wait asks the live site for every new file each 10 seconds, until 12 rounds in a row find them all. After 60
  rounds without that, deploy fails and the live pages stay up, under the new config if it changed. It reads the site's address from
  `dist/sitemap-index.xml`, so a site needs a sitemap
- The second step keeps the previous release's files, so a page already open in someone's browser still finds its own.
  Files from the release before that are gone
- A deploy that adds no files skips the first step and the wait
- Each deploy keeps its build as the `live-release` artifact for 30 days, and tags its Cloudflare version with the run
  that built it. The next deploy asks Cloudflare which version is live and goes from that run's build, so a deploy that
  failed or a rollback made in Cloudflare doesn't mislead it
- When the live version has no kept build, such as before a site's first tagged deploy or after 30 quiet days, it
  deploys in a single step. It does the same, with a warning, when Cloudflare doesn't say what is live

The wait runs from one place, so it can't prove that every location has the files. It makes a missing file unlikely,
not impossible.

The project's `production` environment applies to the deploy job, and GitHub hands that job every secret stored in
the environment, not only the two passed by name. Keep the `production` environment free of secrets; store them in
the repository instead. The checks are named `site / verify`,
`site / preview` and `site / deploy`; require `site / verify` on main. Deploy waits only for verify, so a project
that also runs the duplication gate requires it on main too, which makes every deployed commit one that passed it on
its pull request.

## Duplication

Fails when a change adds duplicated code: a pull request is compared with its base branch, a push with the commit
before it. Duplication already there doesn't fail anything; only new clones do. With nothing to compare against it
fails rather than passing unchecked: an event with no commit before it, such as a first push to a new branch or a
manual run, fails with an error naming the event, and a force push that dropped the commit before it fails with
jscpd's "git ref not found". So call it only on pull requests and pushes to an existing branch.

It runs [jscpd](https://github.com/kucherenko/jscpd), which reads every language these projects use and respects
`.gitignore`. Tests count too.

The project provides a `.jscpd.json` that skips lock files and anything generated:

```json
{
  "ignore": ["**/package-lock.json", "worker-configuration.d.ts"]
}
```

It's called as a job in the project's own CI:

```yaml
jobs:
  duplication:
    uses: ahmedavais/karkhana/.github/workflows/duplication.yml@main
```

## ESLint limits

Structural limits every TypeScript project shares: more than 3 parameters, nesting deeper than 4 blocks and
complexity over 10 are errors; a function over 30 lines is a warning, so a project with long functions stays green
while Habit Hooks coaches them as they get touched. `eslint/structural-limits.test.js` lints a snippet against each.

In test files (`*.test.*`) a `describe` callback is held to 100 lines instead of 30, in any form that names
`describe`: `.skip`, `.only`, `.each` and Playwright's `test.describe` included. Each test inside is usually
short; the block is long because the module under test has many behaviors, so past 100 lines the warning asks whether
that module does more than one thing. Every other function in a test file, `it` callbacks included, keeps the 30-line
limit. ESLint has no option for this, so `eslint/lengths-in-test-files.js` wraps its own `max-lines-per-function` as
two rules, `karkhana/max-lines-per-function` and `karkhana/max-lines-per-describe`.

A project installs karkhana straight from GitHub and spreads the limits into its `eslint.config.js`. npm 12 refuses
git dependencies unless the project allows the ones in its own `package.json`, so the project first adds
`allow-git=root` to its `.npmrc`; without it, `npm install` and Renovate's lock file refresh fail with `EALLOWGIT`:

```sh
echo 'allow-git=root' >> .npmrc
npm install --save-dev github:ahmedavais/karkhana
```

```js
import { structuralLimits } from 'karkhana/eslint-limits';

export default tseslint.config(
  // the project's own configs
  structuralLimits,
);
```

Habit Hooks only knows ESLint's own rule names, so a project that uses it routes karkhana's two rules in
`.habit-hooks/config.toml`:

```toml
[smells."karkhana/max-lines-per-function"]
severity = "enforced"
guide = "oversized-function.md"

[smells."karkhana/max-lines-per-describe"]
severity = "enforced"
guide = "oversized-describe.md"
```

and links the describe guide from karkhana, so Claude is pointed at the module rather than told to split the block:

```sh
mkdir -p .habit-hooks/generic/guides
ln -s ../../../node_modules/karkhana/habit-hooks/oversized-describe.md .habit-hooks/generic/guides/oversized-describe.md
```

Unlike the workflows, this doesn't follow `@main`. The project's `package-lock.json` pins the karkhana commit it
installed, and a change here reaches the project when it runs `npm install --save-dev github:ahmedavais/karkhana` and
commits the lock file. `npm update karkhana` leaves a git dependency's pin where it is.

## Dependency updates

`default.json` is the Renovate preset every project follows, so dependencies stay current without anyone running an
update:

- Patch and minor updates arrive as one pull request on Mondays, which merges itself once every check on it passes
- A lock file refresh arrives as a second pull request. Renovate can't date a refresh, so for npm it passes `--before`
  set to 14 days ago, npm resolves only releases that old, and the refresh merges itself once every check passes
  (`minimumReleaseAgePackageManagerSync`). Renovate can't hold a uv refresh to 14 days, so that one is assigned to
  Ahmed to merge
- A release is taken only once it is 14 days old. A fix for a known vulnerability in a direct dependency skips the
  wait and the schedule, in a pull request of its own, and raises the manifest's range to the fixed version, so a
  later refresh can't resolve below it; transitive fixes arrive with Monday's lock file refresh
- A major release, or an update whose checks fail, stays open and is assigned to Ahmed, so GitHub notifies him. So is
  an update still open and unassigned three days after it opened. Nothing else asks for attention, and no issue lists
  pending updates
- A major release or a workflow tools update that waits takes newer versions only on Mondays (`updateNotScheduled`).
  Without that, Renovate pushes to it whenever another release turns 14 days old, and in karkhana each push runs both
  Opus review passes again. An update that merges itself keeps `updateNotScheduled` on, since Renovate would otherwise
  merge it only on Mondays
- Tool versions pinned inside workflow commands (`npx --yes <tool>@<version>`, `docker run <image>:<version>`) are
  proposed in a pull request of their own that never merges itself: every project runs these workflows at `@main`.
  The exception is the Renovate config validator in karkhana's CI, which runs with read-only access and no secrets:
  its patch and minor updates merge themselves, in a pull request of their own
- Commits start with `ci:`, or `fix:` for a security fix

A project opts in only once CI runs on its pull requests: with no checks, Renovate leaves an update open and tells no
one. It adds a
`renovate.json` and gets the Mend Renovate GitHub App installed on its repo:

```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": ["github>ahmedavais/karkhana"]
}
```

Renovate assigns a failed update only on its next run, which can be a day away, and GitHub tells nobody when a run
started by Renovate's bot fails. So the project's CI ends with the failed update alarm, which assigns a Renovate pull
request to the repository owner once every job before it has finished and one has failed:

```yaml
jobs:
  failed-update-alarm:
    needs: [verify, duplication, downgrade-guard, fresh-release-guard]
    if: failure()
    permissions:
      pull-requests: write
    uses: ahmedavais/karkhana/.github/workflows/failed-update-alarm.yml@main
```

`needs` lists every other job in the workflow. The adversarial review runs in its own workflow, so karkhana's review
workflow calls the same alarm when its review job fails; a project needs nothing more for that.

### Stalled update alarm

An update that never fails can still stall: Renovate merges only once every check on it has passed, been skipped or
come back neutral, so one cancelled or stuck check leaves it open, unassigned, and nobody hears. Each update meant to
wait for Ahmed is assigned to him when it opens, so an unassigned Renovate pull request still open three days later
has stalled. Once a day, the stalled update alarm assigns each one to the repository owner and comments with the
checks that haven't passed. An assigned pull request is skipped, so each stall comes to Ahmed once.

The script is `updates/stalled-update-cli.js`, read from karkhana's main. The project adds a scheduled caller:

```yaml
name: Watch stalled updates

on:
  schedule:
    - cron: "17 13 * * *"
  workflow_dispatch:

permissions:
  contents: read

jobs:
  stalled-update-alarm:
    permissions:
      contents: read
      pull-requests: write
      checks: read
      statuses: read
      actions: read
    uses: ahmedavais/karkhana/.github/workflows/stalled-update-alarm.yml@main
```

It reads each pull request's checks with `gh pr list --json statusCheckRollup`, which also asks for each check's
workflow run. A private repository's token can read those only with `checks: read`, `statuses: read` and
`actions: read`. Grant them in the caller before the shared workflow asks for them: a called workflow can't get more
than its caller grants, and asking for more fails the run at startup.

Renovate reads the preset from karkhana's main, so a policy change reaches every project at once. The
`validate-renovate` job checks the preset on every pull request.

### Downgrade guard

Fails a Renovate pull request that moves a direct dependency to an older locked version, with an error naming the
dependency and both versions. A lock file refresh once moved a security fix back to the vulnerable release; with the
guard, that refresh is red and comes to Ahmed through the failed update alarm instead.

For every `package-lock.json` the pull request changes, it compares the version locked for each dependency the root
package names (`dependencies`, `devDependencies`, `optionalDependencies`, `peerDependencies`) with the base branch's.
Transitive dependencies and git dependencies, which lock a commit rather than a version, aren't compared, and neither
are Python lock files. A lock file the base branch lacks, or that the pull request deletes or moves, passes. With no base branch
to compare with, it fails. Pull requests that people open are skipped: someone lowering a version means to.

The script is `updates/downgrade-guard-cli.js`, read from karkhana's main like the review brief. An npm project calls
it as a job in its CI and adds it to the alarm's `needs`:

```yaml
jobs:
  downgrade-guard:
    uses: ahmedavais/karkhana/.github/workflows/downgrade-guard.yml@main
```

### Fresh release guard

Fails an npm lock file refresh that newly locks a release published less than 14 days before the refresh, with an error
naming the package, its version and its release date. Renovate passes npm a `--before` 14 days back, but when that
fails because a manifest's range now starts at a younger release, such as a security fix, Renovate retries without it
and the refresh can take any transitive release, however new. With the guard, that refresh is red and comes to Ahmed
through the failed update alarm instead of merging itself.

It compares each changed `package-lock.json` at the refresh's own commit with the same file where the refresh branched
off, and asks npm's registry for the release date of each registry release the refresh newly locks. Every locked package
counts as one, with or without a `resolved` address, except git dependencies, `file:` packages and linked workspace
folders. A version that a range starts at, such as `^1.2.3` for 1.2.3, isn't counted when the range comes from the
project's own manifests or a package locked the same way before the refresh, at the same version and address: that's a
security fix the range was raised to, or a package's own floor. Nothing the refresh newly locks or moves excuses a
release, so two fresh releases that pin each other both fail, and so does a git dependency moved to a new commit that
pins one. A range it can't read that way, such as one with `||`, doesn't excuse anything. A release the registry has no
date for, or a package it doesn't know, fails. Each excused release gets a notice naming it and its release date, and a
pass says how many releases were judged on age. It runs only on Renovate's `renovate/lock-file-maintenance` branch,
since an update that raises a range on purpose, such as a security fix, is meant to take a young release.

The script is `updates/fresh-release-guard-cli.js`, read from karkhana's main. An npm project calls it as a job in its
CI and adds it to the alarm's `needs`:

```yaml
jobs:
  fresh-release-guard:
    uses: ahmedavais/karkhana/.github/workflows/fresh-release-guard.yml@main
```

## Following main

Projects call these workflows at `@main`, so a change here reaches every project at once. Every change is checked
here first: main only takes pull requests, `lint-workflows`, `test` and `validate-renovate` must pass on each one,
and the adversarial review asks whether the change lets any project's checks pass while checking less.
