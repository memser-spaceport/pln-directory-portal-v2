# settings-invite Specification

## Purpose

Where a signed-in member finds and copies their personal LabOS invite link (LAB-3398). The backend (LAB-3396) owns the link, sign-up and attribution.

## Requirements

### Requirement: Settings → Invite shows the member's own link

The page `/settings/invite` SHALL read `GET /v1/members/me/invite-link` with the member's session. It SHALL show `inviteUrl` exactly as the API returns it. The page SHALL use no mock link and send no new analytics events.

#### Scenario: The invite tab explains what LabOS offers

- **WHEN** a signed-in member opens Settings → Invite
- **THEN** the page shows the approved intro above the invite link card, even if the link is not available

> Invite someone to the Protocol Labs network. On LabOS they can find teams and members, follow network news, and see events and open roles across 760+ organizations.

#### Scenario: Copy the link

- **GIVEN** a signed-in member and a valid API response
- **WHEN** the member clicks "Copy invite link"
- **THEN** the clipboard gets `inviteUrl` and the button shows "Copied" for 2 seconds

#### Scenario: The browser blocks the copy

- **WHEN** the clipboard is not available or the write fails
- **THEN** the link stays visible and selected, and the page tells the member to copy it by hand

#### Scenario: The request fails

- **WHEN** the API fails or returns a body without an absolute http(s) `inviteUrl`
- **THEN** the page shows no link, shows an alert and offers "Try again"

#### Scenario: Signed-out visitor

- **WHEN** a signed-out visitor opens `/settings/invite`
- **THEN** the app redirects to `/home?returnTo=settings-invite#login` and does not call the API

### Requirement: Entry points open Settings → Invite

The Settings Account group and the “Invite someone to LabOS” avatar menu item SHALL link to `/settings/invite`. The Members list SHALL show “Invite them” for a signed-in search with no results, including URLs with the `search` parameter. The Team Members section SHALL show “Invite team member” beside “Add New” for a lead of the team or a directory admin. It SHALL show no tabs. The role check SHALL not change.

#### Scenario: Team Members section

- **GIVEN** a lead of the current team or a directory admin
- **THEN** the Members section shows “Add New” and “Invite team member”, with no tabs
- **AND** “Invite team member” opens `/settings/invite`
- **GIVEN** another viewer
- **THEN** the section shows neither button and no member edit controls

### Requirement: Member search empty states offer “Invite them.”

The no-results copy SHALL be “Can’t find them? They may not be on LabOS yet. Invite them.”. “Invite them.” SHALL link to `/settings/invite`. Each surface SHALL show it once and keep its own empty state and controls.

#### Scenario: Team Add New member search (R15)

- **GIVEN** the member list has loaded and the search text is not blank
- **WHEN** no member matches
- **THEN** the list shows the invite copy and hides the usual footer invite
- **GIVEN** a blank search, or a member list that is pending or absent
- **THEN** the list shows “No members found”
