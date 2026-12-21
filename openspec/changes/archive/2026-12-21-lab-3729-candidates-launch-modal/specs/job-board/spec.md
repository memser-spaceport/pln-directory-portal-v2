# Spec Delta

## ADDED Requirements

### Requirement: Candidates launch modal audience

The app SHALL show the Candidates launch modal once to a signed-in member whose `candidates_announcement` UI flag is not set and for whom `GET /v1/candidate-pool/announcement` answers `{ "show": true }`. The audience is the current team leads of PL Portfolio teams, decided by the backend. The app SHALL send that request only while the flag is not set. It SHALL never send it, or show the modal, for a signed-out visitor.

#### Scenario: A member in the audience

- **GIVEN** a signed-in member in the launch audience who has not seen the modal
- **WHEN** the member opens a Directory page
- **THEN** the modal "Find candidates for your roles" shows

#### Scenario: Seen on another device

- **GIVEN** a member whose `candidates_announcement` flag is set
- **WHEN** the member opens a Directory page on any device
- **THEN** the modal does not show
- **AND** the app does not ask the announcement endpoint

#### Scenario: Outside the audience

- **GIVEN** a signed-in member for whom the endpoint answers `{ "show": false }`
- **WHEN** the member opens a Directory page
- **THEN** the modal does not show
- **AND** the app does not set the flag

#### Scenario: Signed out

- **GIVEN** a signed-out visitor
- **WHEN** the visitor opens a Directory page
- **THEN** the modal does not show
- **AND** the app does not ask the announcement endpoint

### Requirement: Candidates launch modal read failure

When the announcement endpoint fails, or does not answer in 5 seconds, the app SHALL show no modal and no toast, SHALL NOT sign the member out or reload the page, and SHALL ask again only on the next page load: after the member leaves the site and comes back, not on a move between pages inside the app.

#### Scenario: The endpoint answers an error

- **GIVEN** a signed-in member who has not seen the modal
- **WHEN** the endpoint answers 401, 404 or 500
- **THEN** the page stays as it is, with no modal and no toast
- **AND** the member stays signed in

#### Scenario: Leaving and coming back

- **GIVEN** the read failed on this page load
- **WHEN** the member leaves the site and opens a Directory page again, and the endpoint now answers `{ "show": true }`
- **THEN** the app asks again and the modal shows

### Requirement: Candidates launch modal counts as seen

Not now, the ✕, Escape and a click on the backdrop SHALL close the modal and set `candidates_announcement` once through `PATCH /v1/members/:uid/ui-flags`. Browse candidates SHALL do the same and open `/jobs/candidates?utm_source=job_candidates_announcement_modal&utm_medium=modal`. The modal SHALL NOT count as seen until the member closes it, and SHALL stay open on a client navigation.

#### Scenario: Not now

- **GIVEN** the modal is open
- **WHEN** the member presses Not now
- **THEN** the modal closes and the flag is saved
- **AND** the modal never shows again to this member

#### Scenario: Browse candidates

- **GIVEN** the modal is open
- **WHEN** the member presses Browse candidates
- **THEN** the flag is saved
- **AND** the app opens `/jobs/candidates` with the modal's UTM params

#### Scenario: A double click

- **GIVEN** the modal is open
- **WHEN** the member double-clicks a button
- **THEN** the app saves the flag once and navigates at most once

### Requirement: Candidates launch modal on the Candidates page

`/jobs/candidates` SHALL NOT show the modal. When a member in the launch audience opens that page by any way, the app SHALL set `candidates_announcement` once. It SHALL NOT set the flag for a member outside the audience.

#### Scenario: Arrival from the email

- **GIVEN** a member in the audience who has not seen the modal
- **WHEN** the member opens `/jobs/candidates` from the announcement email
- **THEN** the modal does not show there
- **AND** the flag is saved, so it does not show later

### Requirement: Candidates launch modal and other dialogs

The modal SHALL wait while another dialog or drawer is open, or while the address holds a link that opens one, and SHALL show after it closes. The links it waits for are `?news`, `?post`, `?event`, `?job`, `?applyTo`, `?interestIn`, `?submit`, `?dialog`, `?agent`, `?itemId`, `?showmodal`, the MCP connections drawer (`?request`, `?connection`), and these with one value: `?edit=criteria` (Edit criteria), `?topics=open` and `?postnews=open` (the digest page), `?settings=deployment` (an AI app's Deployment settings). Other values of `edit`, `topics` and `settings` open no dialog and do not make it wait. If another dialog opens over it, the modal SHALL step aside without counting as seen, and SHALL return after that dialog closes. The page SHALL scroll again once every dialog is closed, in any order.

#### Scenario: A shared news story

- **GIVEN** a member in the audience opens a link to a news story
- **WHEN** the story opens
- **THEN** the modal does not show over it
- **AND** the modal shows after the member closes the story

#### Scenario: A link to Edit criteria

- **GIVEN** a member in the audience opens `/teams/<id>/applicants?edit=criteria`
- **WHEN** the page loads
- **THEN** the modal does not show over Edit criteria
- **AND** it shows after the member closes it

#### Scenario: A filter that is not a dialog

- **GIVEN** a member in the audience opens a page with `?topics=ai`
- **WHEN** the page loads
- **THEN** the modal shows

### Requirement: Candidates launch modal placement

The modal SHALL NOT show in the events embed, on the sign-in page for other apps, on pages without the site chrome, or on a full-page AI app (`/apps/<app>` with "hide top navigation"), where the site header is left out too. Focus SHALL move into the modal when it opens, on no button, and back when it closes. With reduced motion, the modal SHALL open and close with no animation.

#### Scenario: A member is typing

- **GIVEN** a member in the audience types in a field when the modal opens
- **WHEN** the member presses Enter or Space
- **THEN** no button of the modal is pressed
- **AND** focus returns to the field after the modal closes

#### Scenario: A full-page AI app

- **GIVEN** a member in the audience opens an AI app that hides the top navigation
- **WHEN** the app shows
- **THEN** the modal does not show
