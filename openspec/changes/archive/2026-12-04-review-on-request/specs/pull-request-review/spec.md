## ADDED Requirements

### Requirement: karkhana reviews its own pull requests when they are ready or asked for
A pull request to karkhana from one of its own branches SHALL be reviewed when it opens, is reopened, becomes ready
for review, gets a push, or gets the `review-requested` label, as long as it is not a draft. A draft, any other label,
and a pull request from a fork SHALL NOT start a review.

#### Scenario: A pull request from a fork
- **WHEN** a pull request that is not a draft opens from a fork of karkhana
- **THEN** no review runs

#### Scenario: A draft opens
- **WHEN** a draft pull request opens
- **THEN** no review runs

#### Scenario: A draft becomes ready
- **WHEN** a draft pull request is marked ready for review
- **THEN** a review runs

#### Scenario: A push to a pull request
- **WHEN** a commit is pushed to a pull request that is not a draft
- **THEN** a review runs

#### Scenario: Another label
- **WHEN** a pull request gets a label other than `review-requested`
- **THEN** no review runs

#### Scenario: A review is asked for
- **WHEN** a pull request that is not a draft gets the `review-requested` label
- **THEN** a review runs

### Requirement: A review retries a transient error, never a usage limit
A review pass whose Claude run finishes with an error returned by the API SHALL run once more, unless the error says a
usage limit was reached, in which case the pass SHALL fail without retrying. Every other failure SHALL fail the pass
without retrying: a run that breaks while executing, a setup failure before Claude runs, or a run out of turns.

#### Scenario: A server overload
- **WHEN** a review pass's run ends with an overloaded server error
- **THEN** the pass runs once more

#### Scenario: A temporary HTTP 429
- **WHEN** a review pass's run ends with a temporary HTTP 429
- **THEN** the pass runs once more

#### Scenario: A usage limit
- **WHEN** a review pass's run ends saying a weekly, session, rolling-window or model-specific usage limit was reached
- **THEN** the pass fails without running again

#### Scenario: A limit named late in a long message
- **WHEN** the usage limit appears past the first 300 characters of the error
- **THEN** the pass still fails without running again

#### Scenario: A setup failure
- **WHEN** a review pass fails before Claude runs, such as a setup error
- **THEN** the pass fails without running again
