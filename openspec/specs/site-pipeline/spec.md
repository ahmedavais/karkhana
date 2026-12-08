# site-pipeline Specification

## Purpose

How a static site on Cloudflare Workers is verified, previewed and deployed through karkhana's shared site pipeline,
what the site promises in return, and which secrets the pipeline may see.

## Requirements

### Requirement: A site's own verify script decides what CI checks
The shared pipeline SHALL run the site's `npm run verify`, with Playwright's Chromium installed, and SHALL take the
built site from `dist/` afterward. What verify checks is the site's to decide; the pipeline SHALL NOT list the
site's steps itself.

#### Scenario: Verify leaves no build
- **WHEN** a site's verify passes but leaves `dist/` empty or missing
- **THEN** the `site / verify` check fails

#### Scenario: The build has hidden files
- **WHEN** the build has a file whose name starts with a dot, such as `.well-known/security.txt` or `.assetsignore`
- **THEN** preview and deploy ship it with the rest of the build

#### Scenario: A site adds a check to its verify script
- **WHEN** a site adds a step to its `verify` script
- **THEN** CI runs that step on the next pull request with no change to karkhana

#### Scenario: Verify fails
- **WHEN** any step of a site's verify fails
- **THEN** the `site / verify` check fails, and no preview is uploaded and nothing is deployed

### Requirement: Each pull request gets a preview to look at
For a pull request from a branch of the site's own repository whose verify passed, the pipeline SHALL upload the built
site as a Cloudflare preview and SHALL keep one comment on the pull request with the preview's URL, updated on each
push rather than added again.

#### Scenario: A second push to the same pull request
- **WHEN** a pull request that already has a preview comment is pushed to again and verify passes
- **THEN** the existing comment shows the new preview URL and no second comment is added

#### Scenario: The preview upload fails
- **WHEN** Cloudflare rejects the preview upload, for example because the token expired, or the upload succeeds but
  wrangler prints no preview URL
- **THEN** the `site / preview` check fails instead of passing without a comment

#### Scenario: A pull request with many comments
- **WHEN** a pull request's preview comment comes after its first 30 comments
- **THEN** a new push still updates that comment and adds no second one

#### Scenario: A pull request from a fork
- **WHEN** a pull request comes from a fork
- **THEN** verify runs and no preview is uploaded

### Requirement: Main deploys only what verify built
A push to main SHALL deploy the `dist/` that verify built in the same run, and only once verify has passed. Nothing
else SHALL deploy from a pull request.

#### Scenario: Verify passes on main
- **WHEN** verify passes on a push to main
- **THEN** that run's build is deployed to production

#### Scenario: A pull request
- **WHEN** the pipeline runs for a pull request
- **THEN** nothing is deployed to production

### Requirement: karkhana gets only the secrets it uses
A site SHALL pass the pipeline only its Cloudflare API token and account ID, each by name, and SHALL keep its
`production` environment free of secrets, since the deploy job runs in that environment and sees its secrets. The
pipeline SHALL NOT be called with every secret of the repository, and SHALL run wrangler only from the site's lock
file.

#### Scenario: A change to karkhana reads secrets
- **WHEN** a change merged to karkhana's main tries to read any other repository secret of a calling site
- **THEN** that secret is not available to it

#### Scenario: A site without wrangler in its dependencies
- **WHEN** a calling site doesn't list wrangler in its dependencies
- **THEN** preview and deploy fail instead of fetching wrangler from the registry

### Requirement: The verify check stays required
A site that calls the pipeline SHALL require `site / verify` on its main branch, so a pull request whose verify fails
cannot merge.

#### Scenario: A pull request whose verify fails
- **WHEN** a pull request's `site / verify` check fails
- **THEN** the pull request cannot be merged
