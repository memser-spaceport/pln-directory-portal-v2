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

### Requirement: Event Calendars in email preferences

While calendars email (`inApp` and `email` from `GET /v1/irl/calendar-notifications`, LAB-3751), `/settings/email` SHALL show an "Event Calendars" card (anchor `#event-calendars`) after "Demo Day Updates". Its "Event emails" switch, "Emails about new and changed events in the calendars you subscribe to.", SHALL show the member's `calendarUpdateEmailsEnabled` from `GET /v1/notification/settings/:memberUid/calendar-update-emails`, disabled until it loads. Otherwise the card SHALL NOT show, nor while the switch is unknown; when the browser then reads it as on (see "Calendar notifications switch" in the event-calendars spec), the card SHALL appear, and a page opened at `#event-calendars` SHALL then scroll to it once.

#### Scenario: Emails going out

- **GIVEN** the API answers `{ "inApp": true, "email": true }`
- **WHEN** a member opens `/settings/email`
- **THEN** the "Event emails" switch shows the member's value, and turning it off saves `{ "calendarUpdateEmailsEnabled": false }` and hides the frequencies

#### Scenario: In-app notices only

- **GIVEN** the API answers `{ "inApp": true, "email": false }`
- **WHEN** a member opens `/settings/email`
- **THEN** there is no "Event Calendars" card

#### Scenario: The switch could not be read

- **GIVEN** the server's read of the switch failed
- **WHEN** a member opens `/settings/email`
- **THEN** there is no "Event Calendars" card until the browser's own read says calendars email

### Requirement: Event email frequency per calendar

While "Event emails" is on, the card SHALL show a "For all calendars" select and one row per calendar in the setting's `calendars` that has a name: its mark, name, kind ("Your calendar", "Focus area", "City" or "Shared calendar") and a select. The choices SHALL be Weekly (the default), As it happens and Off. "For all calendars" SHALL say "Mixed", with "Your calendars have different settings.", while the rows differ.

Each choice SHALL save at once by `PUT` (`{ "all": … }`, which with Weekly or As it happens also turns "Event emails" on, or `{ "calendars": [{ kind, value, frequency }] }`), and a failed save SHALL put back only what it changed, with an error toast, then show again the choices still being saved, so each row shows its latest pick. Saves SHALL run one at a time in the order chosen, and the card SHALL read the setting again only after the last one, so the last choice is the one that stays. With no calendars, the card SHALL say "You don’t subscribe to any calendar yet." with "Browse calendars". Below 640px each select SHALL sit under its calendar's name.

#### Scenario: One calendar set apart

- **GIVEN** every calendar is Weekly
- **WHEN** the member sets Neurotech to As it happens
- **THEN** only Neurotech is saved, and "For all calendars" says "Mixed"

### Requirement: Stop calendar emails from the email link

"Unsubscribe from <calendar>" and the footer's Unsubscribe in a calendar email SHALL open `/settings/email/calendar-updates/stop?token=<token>` (LAB-3751), not indexed and with no referrer, signed out too. The route SHALL read the link with `POST /v1/calendar-update-emails/read`, which changes nothing; only a press SHALL call `/stop` or `/resume`, so a mail scanner opening the link changes nothing. After a press the page SHALL offer the undo.

For one calendar it SHALL ask "Stop emails from <calendar>?" and, stopped, say "You won’t get emails from <calendar> anymore"; for all, "Stop all event emails?" and "You won’t get event emails anymore". Both SHALL link "Change how often" (`/settings/email#event-calendars`) and all email preferences. A calendar link whose subscription is gone (no name, no frequency) SHALL say "You don’t get emails from this calendar" with no button. A calendar link while all event emails are off SHALL say "All your event emails are off", with no button and a "Turn on event emails" link to the card, since a calendar's resume does not turn them on. After a failed read, "Try again" SHALL read the link again in the page.

#### Scenario: Unsubscribed from one calendar

- **GIVEN** a member opens "Unsubscribe from Neurotech" from a calendar email, signed out
- **WHEN** the page loads
- **THEN** nothing is stopped and the page asks "Stop emails from Neurotech?"
- **WHEN** they press "Unsubscribe from Neurotech"
- **THEN** the page calls `/stop` once and offers "Turn them back on"

#### Scenario: One calendar while all event emails are off

- **GIVEN** a member stopped all event emails from a footer
- **WHEN** they open an older "Unsubscribe from Neurotech" link
- **THEN** the page says "All your event emails are off", offers no stop or resume, and links to `/settings/email#event-calendars`

#### Scenario: A link that no longer works

- **GIVEN** the API answers 400, 401 or 404 for the token
- **WHEN** the page loads or a press is answered
- **THEN** it says "This link doesn't work anymore" with a link to all email preferences, and no button
