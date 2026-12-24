## ADDED Requirements

### Requirement: A waiting major release changes only on Mondays
An open pull request for a major release that is not a security fix SHALL take newer versions only on Mondays, unless
Ahmed asks for a rebase in the pull request.

#### Scenario: A newer release midweek
- **WHEN** a major release's pull request is open and a newer version turns 14 days old on a Wednesday
- **THEN** the pull request keeps its version, and no checks or reviews run again, until Monday

#### Scenario: A rebase on request
- **WHEN** Ahmed ticks the rebase checkbox in the pull request on a Wednesday
- **THEN** the pull request updates on Renovate's next run

#### Scenario: A weekly group midweek
- **WHEN** a weekly group's checks finish on a Tuesday
- **THEN** it still merges itself without waiting for Monday

### Requirement: A waiting workflow tools update changes only on Mondays
An open pull request for tools pinned in workflow commands, or for the actions karkhana's own workflows use, that does
not merge itself and is not a security fix SHALL take newer versions only on Mondays, unless Ahmed asks for a rebase in
the pull request.

#### Scenario: A newer duplication checker midweek
- **WHEN** a workflow tools pull request is open and a newer duplication checker turns 14 days old on a Wednesday
- **THEN** the pull request keeps its versions, and no checks or reviews run again, until Monday

#### Scenario: A config validator update midweek
- **WHEN** the checks on a patch or minor update of the Renovate config validator finish on a Tuesday
- **THEN** it still merges itself without waiting for Monday
