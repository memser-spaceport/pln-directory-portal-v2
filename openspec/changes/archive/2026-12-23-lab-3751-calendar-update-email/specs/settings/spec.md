## ADDED Requirements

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
