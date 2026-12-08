# Tasks

## karkhana offers the site pipeline

- [x] Add `.github/workflows/site-pipeline.yml` with `verify`, `preview` and `deploy`, taking the two Cloudflare
  secrets by name, and document it and its caller in `README.md` and `AGENTS.md`. Nothing calls it yet, so main is
  unaffected. Verify: `lint-workflows`, `test` and the review pass; merged after Ahmed's approval. Result: #93, six
  review rounds; rounds one to four found seven real problems, fixed in the pull request (a failed or URL-less preview
  upload passing, the proposal's deploy claim, the caller template's missing concurrency, the comment lookup stopping
  at 30, dropped hidden files, an empty build passing verify). Ahmed chose to merge once a round raised more, so
  rounds five and six are tracked below and #93 merged after round six. Proven from agile-7.com#129 against the
  branch: verify and preview passed, the preview URL served 200, a planted failing test failed `site / verify` with
  no preview, and the comment stayed single
- [x] Follow-up from #93's fifth review: `environment: production` on `deploy` gives the shared job every secret in
  the caller's `production` environment, not only the two passed by name. Neither site has environment secrets
  (measured 2026-12-07), so nothing extra reaches karkhana today, but README and the spec claim more than the
  workflow guarantees. Either move the environment out of the shared workflow or state the limit and keep production
  environments free of secrets. Verify: the README and spec say what the workflow guarantees. Result: kept the
  environment, since it records deployments; the README and spec now say the deploy job sees the environment's
  secrets and that a site keeps its `production` environment free of them
- [x] Follow-up from #93's sixth review: the workflow runs `npx wrangler`, which fetches the newest wrangler from the
  registry when a site doesn't list it in its own dependencies, bypassing the lock file, Renovate's release age and
  the downgrade guard while holding the Cloudflare token. Both sites list wrangler in `devDependencies` (measured
  2026-12-07), so they're pinned today. Run both calls, `wrangler versions upload` in preview and `wrangler deploy`
  in deploy, with `npx --no-install`, and name wrangler in the README's caller contract. Verify: no bare `npx wrangler`
  is left in `site-pipeline.yml`, and a site without wrangler in its dependencies fails preview instead of fetching
  one. Result: both calls run `npx --no-install wrangler`, a grep finds no bare `npx wrangler` left, and
  `npx --no-install wrangler` in a folder without wrangler exits 1 (measured 2026-12-07)

## agile-7.com calls it

- [x] Replace agile-7.com's `verify`, `preview` and `deploy` jobs with a `site` job calling the shared workflow, and
  point the failed update alarm at `site`. Verify: on its pull request `site / verify` passes and the preview comment
  shows a working URL; a planted failing test fails `site / verify` and uploads no preview, and a second push updates
  the one comment. Result: agile-7.com#129; all of it held, with exactly one preview comment after three pushes
- [x] Swap `verify` for `site / verify` in agile-7.com's main ruleset and merge the pull request straight after.
  Verify: the ruleset lists `site / verify`; main's run deploys and watch production passes after it. Result: swapped
  and merged as e4ad2b2 on 2026-12-07; `site / deploy` and watch production passed

## ahmedavais.com calls it

- [x] Do the same in ahmedavais.com: replace the three jobs, point the alarm at `site`, swap the required check and
  merge. Verify: the pull request's `site / verify` passes with a working preview; after the merge main deploys and
  watch production passes. Result: ahmedavais.com#184, swapped and merged as 231267e on 2026-12-07; `site / deploy`
  and watch production passed

## The factory map says so

- [x] Tick "Astro site pipeline" in dev-scripts' `factory.md` and note where it lives. Verify: `run-tests` passes.
  Result: dev-scripts#44
