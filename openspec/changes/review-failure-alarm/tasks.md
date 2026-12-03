# Tasks

## A failing review raises the alarm

- [ ] Prove the gap with a planted failure: a throwaway pull request whose review job fails shows no alarm job.
  Verify: the run has only the review job, failed
- [ ] Add the alarm job to `adversarial-review.yml`. Verify: on the same throwaway pull request, pointed at this
  branch, the alarm job runs after the failed review and skips its assign step because a person opened the pull
  request; `lint-workflows` passes. After the merge, the next karkhana pull request whose review passes shows the
  alarm job skipped
- [ ] Update `README.md`, `AGENTS.md` and the `validator-updates-merge-themselves` design
- [ ] Open the pull request. Verify: its checks and review pass; merged
- [ ] Watch the next Renovate pull request whose review fails. Verify: it is assigned to Ahmed within minutes
