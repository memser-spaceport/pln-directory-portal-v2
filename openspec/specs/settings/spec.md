# settings Specification

## Purpose
TBD - created by archiving change lab-3506-stop-activation-emails. Update Purpose after archive.

## Requirements

### Requirement: Stop activation emails from the email link

The "Stop these emails" link in an activation email SHALL open `/settings/email/stop?token=<token>`. The page SHALL work signed out. When it loads it SHALL send the token to the API once and, on success, show: the label "Email preferences", the title "You won't get these emails anymore", the text "We stopped suggested-action emails to {email}. The weekly digest and other emails you chose still come as usual.", a "Turn them back on" button and a "Manage all email preferences" link to `/settings/email`. It SHALL NOT ask for confirmation first. The layout SHALL match the Figma confirmation page on desktop and mobile.

#### Scenario: One click stops the emails

- **GIVEN** a member opens the stop link from an activation email, signed out
- **WHEN** the page loads
- **THEN** the page tells the API to stop activation emails, once
- **AND** it shows "You won't get these emails anymore" with the member's email address

#### Scenario: Bad or expired link

- **GIVEN** the API refuses the token
- **WHEN** the page loads
- **THEN** it shows "This link doesn't work anymore" and the "Manage all email preferences" link

#### Scenario: No token

- **WHEN** a member opens `/settings/email/stop` without a token
- **THEN** no request is sent and the page shows "This link doesn't work anymore"

### Requirement: Turn activation emails back on

The "Turn them back on" button SHALL send the same token to the API to turn activation emails on again and then show "These emails are back on" with "We'll send suggested-action emails to {email} again." The button SHALL then read "Stop these emails" and stop them again when pressed.

#### Scenario: Undo

- **GIVEN** the page stopped activation emails
- **WHEN** the member presses "Turn them back on"
- **THEN** activation emails are on again and the page says "These emails are back on"

### Requirement: Activation-email switch in email preferences

`/settings/email` SHALL show every signed-in member a "Suggested-action emails" switch with its current value and the text "Occasional emails with suggested actions for you" under it. The switch SHALL be disabled until the value has loaded. Changing it SHALL save the new value for the member.

#### Scenario: Turned back on in settings

- **GIVEN** a member stopped activation emails from an email link
- **WHEN** they open `/settings/email`
- **THEN** the "Suggested-action emails" switch is off
- **AND** turning it on saves it

### Requirement: Calendar updates switch in email preferences

While the daily calendar update emails go out (`email` from `GET /v1/irl/calendar-notifications`, LAB-3751), `/settings/email` SHALL show an "Event Calendars" section: a "Calendar updates" switch with the member's value from `GET /v1/notification/settings/:memberUid/calendar-update-emails`, disabled until it loads, saved by `PUT` there, and "Daily email when events in your subscribed calendars are added, moved or removed." Otherwise it SHALL NOT show.

#### Scenario: Emails going out

- **GIVEN** the API answers `{ "inApp": true, "email": true }`
- **WHEN** a member opens `/settings/email`
- **THEN** the "Calendar updates" switch shows the member's value, and turning it off saves `calendarUpdateEmailsEnabled: false`

#### Scenario: In-app notices only

- **GIVEN** the API answers `{ "inApp": true, "email": false }`
- **WHEN** a member opens `/settings/email`
- **THEN** there is no "Calendar updates" switch

### Requirement: Stop calendar update emails from the email link

The calendar update email's unsubscribe link SHALL open `/settings/email/calendar-updates/stop?token=<token>` (LAB-3751), which SHALL work as the activation emails' stop page, signed out too, with `POST /v1/calendar-update-emails/stop` and `/resume`. Stopped, it SHALL say "We stopped calendar update emails to {email}. Your calendars and the other emails you chose stay as they are."; turned back on, "We'll send calendar update emails to {email} again."

#### Scenario: Unsubscribed from the email

- **GIVEN** a member opens the unsubscribe link from a calendar update email, signed out
- **WHEN** the page loads
- **THEN** the page tells the API to stop calendar update emails, once, and offers "Turn them back on"

#### Scenario: A link that no longer works

- **GIVEN** the API answers 400, 401 or 404 for the token
- **WHEN** the page loads
- **THEN** it says "This link doesn't work anymore" with a link to all email preferences, and no button
