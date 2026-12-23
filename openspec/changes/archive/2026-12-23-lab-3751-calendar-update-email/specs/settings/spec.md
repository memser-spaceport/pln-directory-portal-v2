## ADDED Requirements

### Requirement: Event Calendars in email preferences

While calendars email (`inApp` and `email` from `GET /v1/irl/calendar-notifications`, LAB-3751), `/settings/email` SHALL show an "Event Calendars" card (anchor `#event-calendars`) after "Demo Day Updates". Its "Event emails" switch, "Emails about new and changed events in the calendars you subscribe to.", SHALL show the member's `calendarUpdateEmailsEnabled` from `GET /v1/notification/settings/:memberUid/calendar-update-emails`, disabled until it loads. Otherwise the card SHALL NOT show.

#### Scenario: Emails going out

- **GIVEN** the API answers `{ "inApp": true, "email": true }`
- **WHEN** a member opens `/settings/email`
- **THEN** the "Event emails" switch shows the member's value, and turning it off saves `{ "calendarUpdateEmailsEnabled": false }` and hides the frequencies

#### Scenario: In-app notices only

- **GIVEN** the API answers `{ "inApp": true, "email": false }`
- **WHEN** a member opens `/settings/email`
- **THEN** there is no "Event Calendars" card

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
