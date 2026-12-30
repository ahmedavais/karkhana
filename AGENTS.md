# karkhana

Shared GitHub workflows for Ahmed's projects. See `README.md` for what each one does and how a project calls it.

- Public repo: generic machinery only. Never add a project's URLs, content, secrets or anything from a private repo
- Projects call workflows at `@main`, so a broken change breaks every project's runs at once. Keep changes small
- main only takes pull requests with actionlint, the package tests, the Renovate validator and the body check
  passing, and every review thread resolved (ruleset). `.github/workflows/review.yml`
  has karkhana's own pull requests reviewed with the shared adversarial review, which asks whether a change lets any
  project's checks pass while checking less
- Keep automatic reviews on non-draft PR pushes in this repository because its shared checks reach every caller at
  `@main`. The README caller template uses opened, ready_for_review, and the review-requested label instead, plus
  pushes and reopening on Renovate's pull requests, which merge themselves
- `briefs/adversarial-review.md` is the review brief for every project. Keep it generic: a project's own
  conventions belong in its `AGENTS.md`. `briefs/security-review.md` is the second pass on `risk: high` pull
  requests, on Opus, like the first pass there. Every pull request here is high, so each push gets both passes
- `.github/actions/run-claude` runs Claude on a pull request with one brief and model, retrying once on a transient
  error. A reusable workflow calls it from the `.karkhana` checkout of main, since a relative path resolves in the
  calling project's checkout, so like the brief a change reaches callers only once merged
- karkhana is also a private npm package that projects install from GitHub. `eslint/structural-limits.js` holds the
  shared ESLint limits, and its tests lint snippets exactly at and one past each limit, so changing a limit means
  changing a test. Projects pin a commit in their lock file and take changes with
  `npm install --save-dev github:ahmedavais/karkhana` (`npm update` leaves the pin), not at `@main`.
  In test files, `eslint/lengths-in-test-files.js` holds `describe` callbacks to 100 lines and everything else to 30,
  and `habit-hooks/oversized-describe.md` is the guide projects link for a long `describe`. Both ship through `files`
  in `package.json`; a file left out of it is missing in every project. The rules wrap ESLint's own rule, so `eslint`
  is a peer dependency, and an ESLint upgrade here runs the tests against the new rule
- `review/routine-update.js` decides which Renovate pull requests the review skips; the review job runs it from
  karkhana's main checkout, like the brief
- `updates/downgrade-guard.js` decides which direct dependencies a Renovate pull request moves to an older locked
  version, and `updates/version-order.js` orders versions the way semver does, so the guard needs no `npm ci`. The
  downgrade guard workflow runs the CLI from karkhana's main checkout, so a change reaches callers only once merged
- `updates/fresh-release-guard.js` decides which releases a lock file refresh newly locks and which of those are younger
  than 14 days, excusing a version a range starts at, unless the range comes from something the refresh newly locks or
  moves. Its CLI asks npm's registry for release dates (`NPM_REGISTRY` points it elsewhere, which its tests use) and
  compares the refresh's own commit with its merge base, so a rerun gives the same answer. The workflow runs it only on
  `renovate/lock-file-maintenance`
- `test-support/git-repository.js` builds the throwaway git repository the CLI tests run in; use it for any new CLI
  test that needs a base branch and a change
- `review/review-rules-cli.js` runs before Claude reviews: it copies the base branch's `AGENTS.md` and `REVIEW.md`
  into `.karkhana-rules/`, following symlinks, and removes every `CLAUDE.md`, `CLAUDE.local.md` and `.claude/` from the
  pull request's checkout, so a pull request can't instruct its own review
- `review/risk-tier.js` decides a pull request's risk label from its changed files and the base branch's
  `.github/risk-paths`; `.github/workflows/risk-tier.yml` runs its CLI from karkhana's main checkout and sets the
  label, raising only. karkhana's own `.github/risk-paths` is `**`, so every pull request here is high
- `review/pull-request-body.js` decides whether a pull request's body has Testing, Risk and How to revert sections
  with text; `.github/workflows/pull-request-body.yml` runs its CLI from karkhana's main checkout and skips bots. The
  body reaches the script through an environment variable, never a `${{ }}` in the shell
- `review/pull-request-title.js` decides whether a pull request's title starts with a commit prefix, and holds the
  list. It is the list Ahmed's local commit hook enforces, so a prefix added in one place is added in the other. The
  same job runs its CLI as a second step, so the check projects already require covers it; renaming the job
  `sections` would break every caller's ruleset
- `updates/stalled-update.js` decides which Renovate pull requests have stalled: open more than three days with
  nobody assigned. The stalled update alarm workflow runs its CLI from karkhana's main checkout, on a daily schedule
  in each project, so like the downgrade guard a change reaches callers only once merged
- `.github/workflows/site-pipeline.yml` verifies, previews and deploys an Astro site on Cloudflare Workers. It runs the
  site's own `npm run verify` and is passed only the two Cloudflare secrets, by name, but its deploy job also sees
  every secret in the caller's `production` environment, so callers keep that environment free of secrets. Wrangler
  runs with `npx --no-install`, from the caller's lock file only. Callers require `site / verify` on main, so
  renaming its jobs or the caller's `site` job breaks every caller's ruleset
- `deploy/` holds the two-step deploy's decisions, run by the site pipeline from karkhana's main checkout:
  `live-release.js` picks the release to go from, `page-files.js` adds one release's `_astro/` files to another, and
  `spreading.js` decides when new files have spread. After a first step, the new release is kept as
  `live-release` before its pages deploy, so a run cancelled in between leaves a kept release whose files are already
  live. With no release to go from, it is kept only after it deploys. A reusable workflow can't ask for a
  permission its caller doesn't grant, so grant a new one in every caller before asking for it here
- `test-support/folder.js` builds a throwaway folder of files for tests that need no git
- `default.json` is the Renovate preset every project follows from main, like the workflows. `validate-renovate` checks
  it; a broken preset would stop updates in every project at once
- `.github/workflows/ci.yml` lints every workflow with actionlint and runs `npm test`, and calls the failed update
  alarm when any of its jobs fails on a Renovate pull request. `adversarial-review.yml` calls the same alarm when its
  review job fails, for every project. Prove a new check by planting a failure first
- actionlint checks an action's inputs only for versions in its catalog. Its 1.7.12 catalog has no `@v7` actions,
  so a misspelled input to `actions/setup-node@v7` passes lint (proven with a plant that `@v4` failed on)
- The map of which check runs in which project lives in dev-scripts (private), not here
