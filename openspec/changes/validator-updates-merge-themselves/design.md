## Context

`default.json` groups every tool the custom regex managers find in a workflow command as "workflow tools" and turns off
automerge for them, because every project runs karkhana's workflows at main. The validator is one of those tools: CI's
`validate-renovate` job runs `npx --yes --package renovate@<version> renovate-config-validator --strict` on
`default.json` and `renovate.json`.

## Decisions

- Match the `renovate` package only in karkhana's repository and only in `.github/workflows/ci.yml`. That's the one
  place it runs as the validator, in a job with `contents: read` and no secrets. Elsewhere, an `npx renovate` could be
  a self-hosted Renovate run holding a token, which should still wait for Ahmed
- Give the validator its own group, so its update never shares a pull request with a tool that still waits for Ahmed
- Minor and patch only. A major release keeps its own pull request assigned to Ahmed, like every other major
- Prove the rule with a local Renovate dry run (`--platform=local --dry-run=lookup`, trace logging) that shows the
  validator's branch with automerge on and the major's branch with it off. A committed test would need npm and GitHub
  lookups on every CI run, and asserting on `default.json`'s shape would not test what Renovate makes of it

## Risks / Trade-offs

- A validator release that rejects a valid preset fails `validate-renovate` on its own pull request, so it can't merge
  itself; the failed update alarm assigns it to Ahmed
- A validator release that accepts an invalid preset would let a later broken preset through. The 14-day release age
  and Renovate's own release testing make that unlikely, and a broken preset would show as missing updates in every
  project
