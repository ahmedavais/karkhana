## Why

The spec says an update whose check fails comes to Ahmed within minutes. The failed update alarm only sees the jobs in
a project's CI workflow, though, and the adversarial review runs in its own workflow. A review that fails on a Renovate
pull request, from an expired token, Claude erroring twice, or a run that posts no verdict, holds the update with
nobody told until the stalled update alarm three days later.

## What Changes

- The shared adversarial review workflow calls the failed update alarm when its review job fails, so a Renovate pull
  request whose review fails is assigned to Ahmed within minutes, in every project that calls the review, with no
  change to any project
- A cancelled review, a review skipped as routine and an open review thread still don't raise the alarm

## Capabilities

### New Capabilities

### Modified Capabilities

- `dependency-updates`: a failing review counts as a failing check on an update

## Impact

- `.github/workflows/adversarial-review.yml`, which every project calls at main. Every caller already grants
  `pull-requests: write`, which the alarm needs
- `README.md`, `AGENTS.md`, and the open `validator-updates-merge-themselves` change's design, which says a failing
  review waits three days

### Related context documents

- `openspec/changes/validator-updates-merge-themselves/`: its review found this gap
