# Tasks

## Majors change only on Mondays

- [x] Set `updateNotScheduled: false` on the rule for majors in `default.json`. Verify: Renovate's own package rules
  resolve it to false for majors only, and `validate-renovate` passes. Result: with Renovate 44.264.1, the new preset
  gave false for the config validator's major and an npm major, and left it true for the validator's minor, the weekly
  group and the lock file refresh, with automerge unchanged on all five. Security fixes keep an empty schedule, which
  is always open. The validator passed with `--strict`
- [x] Update the README's dependency updates section
- [x] Open the pull request. Verify: its checks and review pass; merged. Result: karkhana#109 merged on 2026-12-23
- [ ] Watch the open major for a week after the merge. Verify: no pushes outside Monday, New York time, and a weekly
  group whose checks finish after Monday still merges itself. So far, as of Tuesday 2026-12-29 at 09:00: #103 got no
  pushes from the merge until Monday 2026-12-28, though 29 newer releases turned 14 days old in between, then three
  that Monday, each to a newer version, and none on Tuesday. streamdeck-ahmed-toolkit#45, a weekly group whose checks
  finished on Monday, merged itself on Tuesday. streamdeck-ahmed-toolkit#48, a lock file refresh whose checks finished
  on Tuesday, did too. The week ends on 2026-12-30, and no weekly group's checks have finished after Monday yet. #103
  matches the workflow tools rule as well as the majors rule, so it shows the two together hold and can't prove either
  alone. That takes a major that isn't a workflow tool

## Workflow tools change only on Mondays

- [x] Set `updateNotScheduled: false` on both workflow tools rules in `default.json`, and back to true on the config
  validator's. Verify: a local Renovate dry run changes only the workflow tools branch. Result: with Renovate 44.264.1
  and the validator pinned to 44.240.0 so that it had a minor update, only `renovate/workflow-tools` went from true to
  false. Without the validator's own setting, its self-merging branch went false too. Automerge was the same on every
  branch, and the validator passed with `--strict`
- [x] Update the README's dependency updates section
- [x] Open the pull request. Verify: its checks and review pass; merged. Result: karkhana#111 merged on 2026-12-23
- [ ] Watch the next workflow tools pull request that stays open past its Monday. Verify: no pushes until the next one
