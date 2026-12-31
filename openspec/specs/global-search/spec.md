# global-search Specification

## Purpose

The header Search shows team, member, project, event and forum results from `GET /v1/global-search/all`. This spec covers when a search runs, and the admin-only L0/L1 badges on team and member results.

## Requirements

### Requirement: A search runs shortly after the last key

The header Search SHALL ask the API 300ms after the last key, or at once on Enter (`HEADER_SEARCH_DELAY_MS`). It SHALL show only the answer to the text it searches for now: a late answer to an older text SHALL never replace it, and the older request SHALL be stopped. While the next text loads, the last results SHALL stay on screen, and a press on one SHALL open it; the loader SHALL show only when there are none. The panel SHALL be `aria-busy` while old results are shown, and SHALL scroll to the top when the results of another text replace them. A cleared field, an email search, a failed request and an answer without results SHALL leave nothing to keep. A term SHALL count as a search when nobody has typed for 700ms (`SETTLED_SEARCH_DELAY_MS`), or at once on Enter, on a press on its result, or when the person asks the AI about it: it goes to Recent then, and the search event is sent once until the field is cleared, before the event of the press. Fields that filter a list keep their own 700ms.

#### Scenario: The answers arrive in the wrong order

- **GIVEN** a search for "fil" that has no answer yet
- **WHEN** the person types on to "filecoin", its results arrive, and the answer to "fil" arrives after them
- **THEN** the results for "filecoin" stay

#### Scenario: A short stop in the middle of a word

- **WHEN** the person stops for 400ms after "filc", corrects it and types "filecoin"
- **THEN** both are searched, but Recent and the search event get only "filecoin"

#### Scenario: A result is pressed right away

- **WHEN** the person presses a result before the 700ms are over
- **THEN** the text goes to Recent and the search event is sent once, at the press

#### Scenario: Slow typing

- **GIVEN** the results for "file" are on screen
- **WHEN** the person types on to "filecoin" and its answer has not arrived yet
- **THEN** the results for "file" stay until it does, with no loader in between

### Requirement: Admins see access badges on search results

When a directory admin (`directory.admin.full`) opens header Search results, an `L0` team result SHALL show the LAB-3180 team badge after the name. An `L1` team result SHALL show no badge, because an L1 team is approved (LAB-3256). A member result SHALL show the LAB-3180 member badges after the name. The badges SHALL use the same text and tooltip as `components/common/AccessLevelBadges`.

#### Scenario: Admin finds an L0 team

- **GIVEN** a directory admin, and an `L0` team
- **WHEN** the admin searches for the team name
- **THEN** the team result shows "L0" after the name

#### Scenario: Admin finds an L1 team

- **GIVEN** a directory admin, and an `L1` team
- **WHEN** the admin searches for the team name
- **THEN** the team result shows no access badge

#### Scenario: Admin finds a not-approved member

- **GIVEN** a directory admin, and a member with state `PENDING`
- **WHEN** the admin searches for the member name
- **THEN** the member result shows "L0 · Not approved" after the name

### Requirement: Non-admins see no access badges

When the viewer is not a directory admin, search results SHALL show no L0/L1 or Job Aspirant badge. This applies to investors, members and signed-out visitors.

#### Scenario: Investor searches

- **GIVEN** a signed-in investor without `directory.admin.full`
- **WHEN** the investor searches for an `L0` team
- **THEN** the team result shows no access badge

### Requirement: Signed-in empty results offer “Invite them.”

The desktop dropdown, mobile results and search dialog SHALL show the member invite copy in the cases below (LAB-3398 R16).

#### Scenario: A signed-in member search returns no match

- **GIVEN** a signed-in viewer
- **WHEN** a completed search has no results, or the Members category has no members
- **THEN** the surface shows one “Can’t find them? They may not be on LabOS yet. Invite them.” prompt
- **AND** “Invite them.” opens `/settings/invite`
- **AND** the existing search controls stay available

#### Scenario: Signed-out visitor searches

- **GIVEN** a signed-out visitor
- **WHEN** a search has no results
- **THEN** the search shows the empty state with no invite copy

#### Scenario: A search has no result yet

- **WHEN** a search is idle, loads, or fails
- **THEN** the search shows no invite copy
