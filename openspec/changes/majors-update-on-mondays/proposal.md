## Why

A major release waits for Ahmed, but Renovate keeps pushing to its pull request whenever a newer release turns 14 days
old. In karkhana each push runs two Opus review passes. #103, a one-line bump of the Renovate config validator, got 18
review runs in nine days, and all 36 passes came back with no findings. They draw on the same weekly limit as Ahmed's
own sessions.

## What Changes

- An open pull request for a major release takes newer versions only on Mondays, in every project
- So does an open pull request for workflow tools, which also waits for Ahmed
- Every other update keeps its timing: weekly groups, lock file refreshes, the config validator's minor and patch
  updates, and security fixes

## Capabilities

### New Capabilities

### Modified Capabilities

- `dependency-updates`: a waiting major release or workflow tools update changes only on Mondays

## Impact

- `default.json`, which every opted-in project follows at main
- `README.md`
