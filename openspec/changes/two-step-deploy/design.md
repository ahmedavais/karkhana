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
- Keep the new release before deploying its pages. If a run is cancelled in between, the next one starts from pages
  whose files are already live. The other order could leave an older release kept, and the next deploy would put its
  pages back for a few minutes
- With no release to go from, keep the new one only after it deploys, since its files were never sent ahead. A failed or
  cancelled first deploy then leaves nothing kept, and the next deploy is a single step again
- 30 days of keeping, not 90. Only the newest is used, Renovate normally causes a deploy each week, and artifacts count
  toward a private repository's storage limit
- Wait for 12 good rounds in a row, 10 seconds apart. The one gap measured was under about two minutes. One missing
  file starts the count again
- When the files never settle, fail with the live pages untouched. The failed run on main is the alarm
- `actions: read` is granted by every caller first. A reusable workflow that asks for more than its caller grants
  doesn't start, which would stop pull request checks too

## Risks / Trade-offs

- The wait asks from one GitHub runner, so it can't see every location
- A longer deploy is more often cancelled by the next push. At every point the live pages have their files
- After a rollback made in Cloudflare, the first step briefly restores the rolled-back pages. The README says to revert
  with a commit
