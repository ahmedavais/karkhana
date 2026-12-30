## Context

Cloudflare documents this as version skew:
https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/. Its advice for new pages is to first
deploy the existing pages with both releases' files, then change the pages in a later deploy that keeps those files.

## Decisions

- Two deploys in one job, not a Worker that looks up missing files in storage. That adds server code, billing and
  another credential to sites that are plain files
- Not a gradual rollout with version affinity. Cloudflare says files can still go missing while each change spreads
- Only `_astro/` files are carried over. Astro names them by their content, so two releases never disagree about one.
  Anything with a fixed name belongs to the release that is live
- The previous release comes from a build artifact, not from the live site, because Cloudflare can change pages on the
  way out and the site has no list of its files
- The artifact is called `live-release` and holds only what verify built. Keeping the merged folder instead would grow
  with every deploy
- Only an artifact from the site's own main counts. A pull request, a fork's included, can upload one of any name
- Cloudflare says which release is live. Each deploy tags its version with the run that built the pages, and the next
  one looks up the live version's tag. Taking the newest kept build instead goes wrong whenever a deploy fails or is
  cancelled after its build is kept, and after a rollback made in Cloudflare. Each build is kept before its pages
  deploy, so whatever is live has one
- When Cloudflare doesn't answer, deploy in a single step with a warning. A brand new site has no version to ask about,
  so failing there would block its first deploy
- 30 days of keeping, not 90. Only the live one is used, Renovate normally causes a deploy each week, and artifacts count
  toward a private repository's storage limit
- Wait for 12 good rounds in a row, 10 seconds apart. The one gap measured was under about two minutes. One missing
  file starts the count again
- When the files never settle, fail with the live pages still up. The failed run on main is the alarm
- `actions: read` is granted by every caller first. A reusable workflow that asks for more than its caller grants
  doesn't start, which would stop pull request checks too

## Risks / Trade-offs

- Both steps use the new commit's wrangler config, so a changed setting serves the old pages for a few minutes, or until
  the next deploy when the files never settle. Accepted: the sites are only files and their config rarely changes.
  Keeping each release's config with its build would add another thing to match up for a rare, short case. A site that
  gains Worker code needs this decided again
- The wait asks from one GitHub runner, so it can't see every location
- A longer deploy is more often cancelled by the next push. At every point the live pages have their files
- A page left open across two deploys that finish close together can still lose its files, since each release keeps only
  the one before it
