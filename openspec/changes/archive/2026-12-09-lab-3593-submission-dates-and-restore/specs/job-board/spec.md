## MODIFIED Requirements

### Requirement: Private role rows

A private row SHALL show its age only from a posted or first-detected date that the API sends. Without one, the row SHALL show no age. The row SHALL NOT show a placeholder date.

#### Scenario: A private row without a date

- **GIVEN** an In review, Rejected, or Inactive row that has no posted or first-detected date
- **WHEN** a team lead or a Directory Admin opens the Job Board
- **THEN** the row shows no age

### Requirement: Review, edit, hide, and restore

After Mark inactive or Bring back succeeds, the row and the role drawer SHALL show the status in the write response at once, with no page reload. A role that the crawler closed SHALL show Closed.

#### Scenario: Bring back a role

- **GIVEN** an Inactive row on the Job Board
- **WHEN** a team lead presses Bring back and the API answers LIVE
- **THEN** the row drops the Inactive Badge without a page reload
