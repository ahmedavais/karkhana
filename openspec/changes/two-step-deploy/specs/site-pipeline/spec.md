## MODIFIED Requirements

### Requirement: Main deploys only what verify built
A push to main SHALL deploy the pages that verify built in the same run, and only once verify has passed. Files from
the previous release SHALL be the only addition to that build. Nothing else SHALL deploy from a pull request.

#### Scenario: Verify passes on main
- **WHEN** verify passes on a push to main
- **THEN** that run's build is deployed to production

#### Scenario: A pull request
- **WHEN** the pipeline runs for a pull request
- **THEN** nothing is deployed to production

## ADDED Requirements

### Requirement: A page's files are live before the page
When a build has files under `_astro/` that the live release lacks, the pipeline SHALL first deploy the live pages with
those files added, and SHALL deploy the new pages only after the site has served every new file in 12 rounds in a row.

#### Scenario: A release with new files
- **WHEN** a push to main builds a page that loads a new script
- **THEN** the script is deployed beside the live pages first, and the page follows once the site keeps serving it

#### Scenario: A file goes missing during the wait
- **WHEN** one round finds a new file missing after earlier rounds found it
- **THEN** the count of good rounds starts again

#### Scenario: The files never settle
- **WHEN** 60 rounds pass without 12 good ones in a row
- **THEN** the `site / deploy` check fails and the live pages stay up

#### Scenario: The wrangler config changed too
- **WHEN** a push changes the wrangler config and adds files under `_astro/`
- **THEN** the new config goes live in the first step, with the live pages

#### Scenario: A release with no new files
- **WHEN** a build adds no file under `_astro/`
- **THEN** it deploys in a single step with no wait

#### Scenario: No kept build of what is live
- **WHEN** the live version names no run, or that run's build was never kept or has expired
- **THEN** the new build deploys in a single step

#### Scenario: Cloudflare doesn't say what is live
- **WHEN** asking Cloudflare for the live version fails
- **THEN** the new build deploys in a single step and the run shows a warning

### Requirement: Deploy starts from what is live
The pipeline SHALL ask Cloudflare which version is live and SHALL start from the build of the run that version is tagged
with. It SHALL only use a build kept by the site's own main.

#### Scenario: The last deploy failed after its first step
- **WHEN** a deploy put its files beside the live pages and then failed to deploy its own pages
- **THEN** a rerun or the next push starts again from the pages that are live, and keeps their files

#### Scenario: A rollback made in Cloudflare
- **WHEN** someone rolls the site back to an earlier release in Cloudflare whose build is still kept
- **THEN** the next deploy starts from that earlier release

### Requirement: A page already open keeps its files
Each release SHALL include the previous release's files under `_astro/`, when that release has been kept.

#### Scenario: A page open during a deploy
- **WHEN** a visitor opened a page before a deploy and it asks for one of its files afterward
- **THEN** the site still serves that file
