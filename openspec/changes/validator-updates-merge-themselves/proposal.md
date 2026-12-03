## Why

Every minor or patch release of Renovate brings Ahmed a pull request he has to merge by hand, because karkhana pins the
Renovate config validator inside a workflow command and every workflow tool waits for him. The validator only checks
karkhana's own Renovate preset, with read-only access and no secrets, so holding it back protects nothing and makes
Ahmed a bottleneck.

## What Changes

- In karkhana itself, a minor or patch update of the Renovate config validator merges itself once every check passes,
  in a pull request of its own
- karkhana's CI calls the failed update alarm, as every project's CI does, so a failing CI job on one of karkhana's
  own updates that merge themselves comes to Ahmed at once instead of three days later
- Every other tool pinned in a workflow command, the validator's major releases, and the validator in any other project
  still wait for Ahmed

## Capabilities

### New Capabilities

### Modified Capabilities

- `dependency-updates`: the Renovate config validator is an exception to tools pinned in workflow commands never
  merging themselves

## Impact

- `default.json`, which every opted-in project follows at main; the new rule matches only karkhana's repository
- `.github/workflows/ci.yml`, `README.md` and `AGENTS.md`

### Related context documents

- `openspec/changes/archive/2026-11-09-add-dependency-updates/`: the story that made workflow tools wait for Ahmed
