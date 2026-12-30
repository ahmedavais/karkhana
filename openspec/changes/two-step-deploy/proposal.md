## Why

For a minute or two after a deploy, a page can fail because one of its own files comes back "not found". Each
Cloudflare release lists its own files and reaches locations one by one, so a new page can ask a location that is still
on the old release for a file only the new one has. On 2026-12-30 a site's new script was still missing from some
answers 79 seconds after its deploy finished, and one toy broke for some visits. A page left open across a deploy has
the opposite problem: its files are gone.

## What Changes

- Deploy first puts the new files beside the live pages, waits until the site keeps serving them, then deploys the new
  pages
- Each release keeps the previous release's files, so pages already open keep working
- Each deploy keeps its build and tags its Cloudflare version with the run that built it, so the next one can find what
  is live
- **BREAKING**: a calling site grants the pipeline `actions: read`

## Capabilities

### New Capabilities

### Modified Capabilities

- `site-pipeline`: how main deploys what verify built

## Impact

- `.github/workflows/site-pipeline.yml`, which every site calls at main, and the new `deploy/` folder it runs
- Every calling site's workflow, which has to grant the permission before this merges
- A deploy that changes files takes about 3 minutes longer (estimated)
- `README.md`, `AGENTS.md`
