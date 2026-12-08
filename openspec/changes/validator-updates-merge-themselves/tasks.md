# Tasks

## The validator merges itself

- [x] Add a package rule to `default.json` that gives the Renovate config validator in karkhana's CI its own group with
  automerge on, for minor and patch updates. Verify: a local Renovate dry run against the old preset shows
  `renovate/workflow-tools` with automerge off, and against the new one shows the validator's own branch with
  automerge on and `renovate/major-workflow-tools` with it off; `validate-renovate` passes. Result: with Renovate
  44.254.1, the old preset put 44.255.0 on `renovate/workflow-tools` with automerge off. The new one put it on
  `renovate/renovate-config-validator` with automerge on, and kept 45.14.1 on `renovate/major-workflow-tools` with it
  off. Run as any other repository, or with `renovate` pinned in another workflow file, the update stayed on
  `renovate/workflow-tools` with automerge off. The validator passed with `--strict`
- [x] Update the README's line on tools pinned in workflow commands
- [x] Have karkhana's CI call the failed update alarm, after the review found that a failing validator update would
  wait three days unassigned. Verify: `lint-workflows` passes
- [x] Open the pull request. Verify: its checks and review pass; merged. Result: karkhana#86 merged on 2026-12-03
- [x] Watch the validator's next update. Verify: it opens on its own branch and merges itself once its checks pass.
  Result: karkhana#91 opened on `renovate/renovate-config-validator` and Renovate merged it
- [ ] Watch the next karkhana update with a failing check. Verify: it is assigned to Ahmed within minutes
