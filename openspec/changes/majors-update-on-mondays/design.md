## Context

`schedule` in `default.json` limits when Renovate opens a pull request. Updating one that is already open ignores the
schedule unless `updateNotScheduled` is false. karkhana reviews every push, because its workflows reach every project
at `@main`, and every file in it is high risk, so a push costs two Opus passes.

## Decisions

- Set `updateNotScheduled: false` on the rule for majors. They already never merge themselves, so nothing waits on the
  pushes this stops
- Leave it on everywhere else. Outside the schedule, Renovate returns before it reaches automerge, so a weekly group
  whose checks finish after Monday would sit until the next one
- Keep reviewing karkhana's own Renovate updates. That was a deliberate choice in review by risk, and Monday's push
  still gets both passes

## Risks / Trade-offs

- A major that conflicts with main stays conflicted until Monday. Ticking the rebase checkbox in the pull request
  updates it sooner
- Renovate can still push several times on a Monday: five of #103's 18 runs were on Mondays, New York time
- Security fixes carry their own schedule, which is always open, so a major that fixes a vulnerability still updates
  at once
