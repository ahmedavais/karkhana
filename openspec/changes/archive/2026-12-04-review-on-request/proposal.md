## Why

Reviews ran on every push to every pull request, so many of them re-reviewed the same branch. When Claude's
usage limit ran out, the shared review retried anyway, spending a second run that could only fail again.

## What Changes

- The README's caller template reviews a non-draft pull request when it opens, becomes ready for review, or gets the
  `review-requested` label, instead of on every push
- karkhana's own caller keeps reviewing every push and reopening as well, because its changes reach every project at
  main (Ahmed, 2026-10-30)
- The shared review retries once on a transient error, such as a server overload or a temporary HTTP 429, and never
  on a usage limit, which fails the job

## Capabilities

### New Capabilities

### Modified Capabilities

- `pull-request-review`: when karkhana's own review runs, and which review errors are retried

## Impact

- `.github/workflows/review.yml`, the README caller template, and the shared retry decision in `review/review-error.js`
- Projects keep their own triggers until each adopts the template
