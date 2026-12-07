## Why

ahmedavais.com and agile-7.com each keep their own copy of the same pipeline: verify a pull request, upload a preview
for it, and deploy main to Cloudflare. The copies have already drifted (one runs `npm run verify`, the other lists its
steps), and a fix to one reaches the other only if someone remembers. Watch production, the review and the duplication
gate already reach every project from karkhana; the site pipeline is the largest piece still copied.

## What Changes

- A new reusable workflow that verifies an Astro site on Cloudflare Workers, uploads a preview for each pull request
  and comments its URL, and deploys main once verify passes; the duplication gate stays in each site, whose ruleset
  requires it on every pull request
- ahmedavais.com and agile-7.com call it from their `ci.yml` instead of keeping their own jobs, and keep their
  triggers, concurrency, risk tier, downgrade guard and failed update alarm
- Their rulesets require the shared workflow's checks under their new names
- `README.md` documents the workflow and how a site calls it

## Capabilities

### New Capabilities

- `site-pipeline`: verify, preview and deploy for a static site on Cloudflare Workers

### Modified Capabilities

## Impact

- A new reusable workflow in `.github/workflows/`, called at `@main` like the others
- `ci.yml` and the main ruleset in ahmedavais.com and agile-7.com
- `README.md`, `AGENTS.md`
- dev-scripts' `factory.md`: the map and the "Astro site pipeline" item

### Related context documents

- dev-scripts' `factory.md`, section "Sharing": why callers follow `@main` and how karkhana guards its main
