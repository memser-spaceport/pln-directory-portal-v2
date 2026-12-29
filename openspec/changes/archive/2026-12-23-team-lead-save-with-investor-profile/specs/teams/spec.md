## ADDED Requirements

### Requirement: Team profile saves do not send the investor profile

A save from a team profile form that uses the shared team save SHALL NOT send `investorProfile`. The investor profile SHALL change only from the fund details form, which uses the team investor-profile update. A team lead SHALL be able to save the other team fields when the team has an investor profile.

#### Scenario: Team lead saves team details

- **GIVEN** a team with an investor profile and a signed-in lead of that team
- **WHEN** the lead edits the team details and saves
- **THEN** the save request has no `investorProfile`
- **AND** the other edited fields are saved

#### Scenario: Team lead saves another team profile section

- **GIVEN** a team with an investor profile and a signed-in lead of that team
- **WHEN** the lead saves contact details, members, tags, or focus areas
- **THEN** the save request has no `investorProfile`
