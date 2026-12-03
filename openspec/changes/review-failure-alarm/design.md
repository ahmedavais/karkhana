## Context

`failed-update-alarm.yml` assigns a Renovate pull request to the repository owner. Each project's CI calls it with
`needs` on every other CI job and `if: failure()`. The review is a separate workflow: each project's caller uses
karkhana's `adversarial-review.yml` at main, so the alarm never sees a review that fails.

## Decisions

- Add the alarm as a second job inside `adversarial-review.yml`, with `needs: review` and `if: failure()`, instead of in
  each project's caller. Every project gets it at once, and a new project can't forget it
- Call `failed-update-alarm.yml` by its full path at main. A relative path in a reusable workflow resolves in the
  calling project
- Grant the job `pull-requests: write` only. Every caller grants it at the workflow level already (each project's
  `adversarial-review.yml` and karkhana's `review.yml`), so the call can't fail to start for want of a permission
- `failure()` is false for a cancelled job, so a review that a newer push cancels raises nothing. A review skipped as
  routine succeeds, and an open thread fails no check, so neither raises the alarm. The alarm's own job still acts
  only on pull requests opened by Renovate's bot
- Prove it with a planted failure: a throwaway pull request whose caller points at this branch and whose review job
  fails on purpose. The alarm job runs, and its assign step is skipped because a person opened the pull request. A
  run without the plant shows the alarm job skipped

## Risks / Trade-offs

- When Claude's weekly limit runs out, every Renovate pull request reviewed in that window fails its review and is
  assigned to Ahmed. Those updates can't merge until the review passes, so the assignment is true, if noisy
- An open review thread on an update still waits for the stalled update alarm's three days, because it fails no check
