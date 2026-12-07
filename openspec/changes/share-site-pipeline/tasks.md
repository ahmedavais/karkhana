# Tasks

## karkhana offers the site pipeline

- [ ] Add `.github/workflows/site-pipeline.yml` with `verify`, `preview` and `deploy`, taking the two Cloudflare
  secrets by name, and document it and its caller in `README.md` and `AGENTS.md`. Nothing calls it yet, so main is
  unaffected. Verify: `lint-workflows`, `test` and the review pass; merged after Ahmed's approval

## agile-7.com calls it

- [ ] Replace agile-7.com's `verify`, `preview` and `deploy` jobs with a `site` job calling the shared workflow, and
  point the failed update alarm at `site`. Verify: on its pull request `site / verify` passes and the preview comment
  shows a working URL; a planted failing test fails `site / verify` and uploads no preview, and a second push updates
  the one comment
- [ ] Swap `verify` for `site / verify` in agile-7.com's main ruleset and merge the pull request straight after.
  Verify: the ruleset lists `site / verify`; main's run deploys and watch production passes after it

## ahmedavais.com calls it

- [ ] Do the same in ahmedavais.com: replace the three jobs, point the alarm at `site`, swap the required check and
  merge. Verify: the pull request's `site / verify` passes with a working preview; after the merge main deploys and
  watch production passes

## The factory map says so

- [ ] Tick "Astro site pipeline" in dev-scripts' `factory.md` and note where it lives. Verify: `run-tests` passes
