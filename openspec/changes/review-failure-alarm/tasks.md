# Tasks

## A failing review raises the alarm

- [x] Prove the gap with a planted failure: a throwaway pull request whose review job fails shows no alarm job.
  Verify: the run has only the review job, failed. Result: on throwaway #87, run 47216095904 had only
  `review / review`, failed
- [x] Add the alarm job to `adversarial-review.yml`. Verify: on the same throwaway pull request, pointed at this
  branch, the alarm job runs after the failed review and skips its assign step because a person opened the pull
  request; `lint-workflows` passes. After the merge, the next karkhana pull request whose review passes shows the
  alarm job skipped. Result: on #87 pointed at this branch, run 47216313842 showed
  `review / failed-update-alarm / assign-owner` skipped by its Renovate check. With the alarm pointed at a copy
  that only prints, run 47216508145 ran it after the failed review and printed "The alarm would assign pull request
  87". The skip after a passing review is left to watch after the merge
- [x] Update `README.md`, `AGENTS.md` and the `validator-updates-merge-themselves` design
- [x] Open the pull request. Verify: its checks and review pass; merged. Result: karkhana#88 merged on 2026-12-03
- [ ] Watch the next Renovate pull request whose review fails. Verify: it is assigned to Ahmed within minutes
