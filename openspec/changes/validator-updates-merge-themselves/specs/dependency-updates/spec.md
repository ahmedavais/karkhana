## MODIFIED Requirements

### Requirement: Tools pinned in workflow commands are proposed, not merged
A tool version written inside a karkhana workflow command SHALL be proposed under the same 14-day rule as a declared
dependency, in a pull request of its own that SHALL NOT merge itself and SHALL be assigned to Ahmed, because every
project runs karkhana's workflows at `@main`. The one exception is the Renovate config validator in karkhana's own CI:
its patch and minor updates SHALL merge themselves like any other passing update, in a pull request of their own,
because it runs with read-only access and no secrets.

#### Scenario: A newer duplication checker
- **WHEN** the duplication checker pinned in karkhana's shared workflow has a release at least 14 days old
- **THEN** a pull request proposes the new version, assigned to Ahmed, and does not merge itself

#### Scenario: A newer Renovate config validator
- **WHEN** the Renovate config validator pinned in karkhana's CI has a patch or minor release at least 14 days old, and
  every check on its pull request has passed with no review thread open
- **THEN** the pull request, with only that update, merges without anyone acting

#### Scenario: A Renovate config validator update the review questions
- **WHEN** a review pass leaves an open thread on a Renovate config validator update whose checks have passed
- **THEN** the pull request stays open, and the stalled update alarm assigns it to Ahmed after three days

#### Scenario: A new major Renovate config validator
- **WHEN** the Renovate config validator has a new major release
- **THEN** a pull request of its own opens, assigned to Ahmed, and does not merge itself
