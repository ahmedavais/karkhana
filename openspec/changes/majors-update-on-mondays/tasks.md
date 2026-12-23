# Tasks

## Majors change only on Mondays

- [x] Set `updateNotScheduled: false` on the rule for majors in `default.json`. Verify: Renovate's own package rules
  resolve it to false for majors only, and `validate-renovate` passes. Result: with Renovate 44.264.1, the new preset
  gave false for the config validator's major and an npm major, and left it true for the validator's minor, the weekly
  group and the lock file refresh, with automerge unchanged on all five. Security fixes keep an empty schedule, which
  is always open. The validator passed with `--strict`
- [x] Update the README's dependency updates section
- [ ] Open the pull request. Verify: its checks and review pass; merged
- [ ] Watch the open major for a week after the merge. Verify: no pushes outside Monday, New York time, and a weekly
  group whose checks finish after Monday still merges itself
