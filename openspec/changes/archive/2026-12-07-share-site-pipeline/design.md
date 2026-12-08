# Design

## Context

ahmedavais.com and agile-7.com run the same three jobs in their `ci.yml`: verify builds and checks the site and keeps
`dist/` as an artifact, preview uploads it as a Cloudflare preview for a pull request and comments the URL, and deploy
ships it from main. Around those jobs each site also calls karkhana for the duplication gate, the downgrade guard, the
risk tier and the failed update alarm. Both sites' `verify` npm scripts are identical (measured 2026-12-07);
ahmedavais.com's CI lists the steps one by one, agile-7.com's runs `npm run verify`. Both main rulesets require a pull
request and the checks `verify`, `duplication / new-clones` and `sections / sections`; ahmedavais.com also requires
`commit-prefixes`.

```mermaid
flowchart LR
  subgraph site["ahmedavais.com / agile-7.com ci.yml"]
    dup["duplication"]
    guard["downgrade-guard"]
    risk["risk-tier"]
    call["site"]
    alarm["failed-update-alarm"]
  end
  subgraph shared["karkhana site-pipeline.yml"]
    verify["verify: npm run verify"] --> preview["preview + URL comment (PR)"]
    verify --> deploy["deploy (main)"]
  end
  call --> shared
  dup & guard & risk & call -. failure .-> alarm
```

## Goals / Non-Goals

**Goals:**
- One copy of verify, preview and deploy, reaching both sites from karkhana's main
- No moment when a site's main stops requiring verify

**Non-Goals:**
- pelican-api, which deploys a Worker with no preview and no browser sensors
- Moving the duplication gate, downgrade guard, risk tier or alarm: each is already shared
- Changing what either site's verify checks

## Decisions

### A site passes the two Cloudflare secrets by name

The caller passes `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as named secrets. karkhana is public and followed
at `@main`, so any change merged there runs with what the sites hand it. (Ahmed, 2026-12-07.)

Rejected: `secrets: inherit`. Every secret of the site would reach karkhana, the review's `CLAUDE_CODE_OAUTH_TOKEN`
included.

### Duplication stays in the caller and deploy no longer waits for it

A shared workflow can't wait on a job of its caller, so deploy waits only for verify. Both rulesets require a pull
request and `duplication / new-clones` before anything reaches main, so every commit that deploys already passed
duplication on its pull request (inferred from the rulesets). The duplication check keeps its name. (Ahmed,
2026-12-07.)

Rejected: nesting the duplication gate in the shared workflow. It would be renamed to
`site / duplication / new-clones` in both rulesets for no protection the rulesets don't already give.

Rejected: the caller's `site` job waiting for duplication. Every preview would wait, and a pull request with a copied
block would get no verify result.

### Verify runs the site's `npm run verify`

The site's own script is the contract: karkhana runs it with Chromium installed and takes `dist/`. A site that adds a
check gets it in CI without a karkhana change. ahmedavais.com's CI log shows one step instead of seven; a failure still
names the npm script that failed. (Ahmed, 2026-12-07.)

Rejected: listing the seven steps in the shared workflow, which would drift from each site's script. Rejected: an
input listing the steps, flexibility no site needs.

### The required check is swapped, then the pull request merges

A check from a shared workflow is named `<caller job> / <shared job>`, so `verify` becomes `site / verify` and no job
name keeps the old one. For each site, once its caller pull request is green, the ruleset's `verify` is replaced with
`site / verify` and the pull request merges straight after. Other open pull requests are blocked until they rerun on
the new main; Renovate rebases its own. (Ahmed, 2026-12-07.)

Rejected: dropping `verify` first and requiring `site / verify` after the merge, which leaves main requiring no
verify in between.

### Small choices

- The shared workflow is `site-pipeline.yml`, its jobs `verify`, `preview` and `deploy`, and the caller's job `site`
- The preview comment keeps today's logic: one bot comment starting `Preview:`, updated on each push
- The caller grants the `site` job `contents: read` and `pull-requests: write`, the most any shared job needs; deploy
  keeps the caller's `production` environment
- The failed update alarm in each caller needs `site` in place of `verify` and `preview`
- agile-7.com goes first: its CI already runs `npm run verify`, so the swap changes the least there
