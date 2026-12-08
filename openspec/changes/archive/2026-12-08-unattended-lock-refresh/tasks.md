# Tasks

## The validator knows the flag

- [x] Pin `validate-renovate` to Renovate 44.236.0 and write `dependencyDashboard` as `{ "enabled": false }`, with no
  change in behavior. Verify: the preset with the flag fails at 44.206.3, 44.230.0 and 44.235.5 as an unknown option
  and passes at 44.236.0; the old pin rejects the new `dependencyDashboard` form. Result: measured on 2026-11-25, as
  listed; the unchanged preset fails `--strict` at 44.236.0 and later only on the `dependencyDashboard` migration

## npm lock file refreshes merge themselves

- [x] Set `minimumReleaseAgePackageManagerSync: true` and add the `packageRules` entry that merges `npm` lock file
  refreshes. Update the README. Verify: `validate-renovate` passes at 44.236.0; a dry run with the branch's preset
  merges the npm refresh and holds the uv one. Result: on 2026-11-25 the validator passed at 44.236.0 and 44.257.3. A
  read-only `--dry-run=full` of Renovate 44.257.3 on agile-7.com logged that npm enforces the minimum release age,
  set `automerge=true` on the refresh and passed npm `--before=2026-11-11`; on buzzword-weather it marked the uv
  refresh pending for lack of a release timestamp, with no automerge
- [x] Merge once 44.236.0 is 14 days old, after 2026-11-26 13:43 UTC. Verify: the pull request's checks and review pass.
  Result: merged as karkhana#55 on 2026-11-29
- [x] Watch the first Monday after the merge. Verify: in each npm project, the refresh's `renovate/stability-days`
  passes, the refresh merges itself, and its lock file holds no version younger than 14 days at the refresh;
  buzzword-weather's refresh stays open and assigned to Ahmed. If a refresh stays pending, record it and turn the flag
  off. Result: on 2026-11-30 Renovate merged agile-7.com#115, ahmedavais.com#170 and streamdeck-ahmed-toolkit#28 itself,
  and the fresh-release guard, run on 2026-12-08 against each squash commit, found no release younger than 14 days in
  any of them; buzzword-weather#36 came to Ahmed, who merged it

## Fresh-release guard

- [x] Write the check test-first in `updates/`, next to the downgrade guard: for each `package-lock.json` a lock file
  refresh changes, fail on each newly locked version published less than 14 days before the pull request, naming the
  package, version and date, unless a manifest's range requires that version. Verify: it fails on a planted young
  transitive version and passes a refresh of old enough releases. Result: 35 tests in
  `updates/fresh-release-guard*.test.js`. Live against npm's registry on 2026-12-08, a planted lock taking `@types/node`
  26.6.11, released 2026-11-26, failed naming it and its date, and agile-7.com's real refreshes #128 and #131 passed;
  their newly locked releases were 14 to 17 days old, checked by hand with `npm view`
- [x] Add it as a reusable workflow and document it in `README.md` and `AGENTS.md`. Verify: `lint-workflows` passes;
  the pull request's checks and review pass; merged. Result: karkhana#97 merged on 2026-12-08 after five review
  rounds. The rounds found that a lock file with no `resolved` passed unchecked, that fresh releases or a moved git
  dependency could excuse a fresh release, that a lock file over 1 MiB crashed the CLI, and that an excused release
  was counted as old enough; each is fixed with a test
- [x] In each npm project that follows the update policy, add the check as a CI job and to the failed update alarm's
  `needs`, one pull request each. Verify: each pull request's checks and review pass; merged. Result: agile-7.com#133,
  ahmedavais.com#197 and streamdeck-ahmed-toolkit#39 merged on 2026-12-08 with no findings. The job first runs on the
  next Monday refresh. pelican-api stays out of the update policy until its freeze
