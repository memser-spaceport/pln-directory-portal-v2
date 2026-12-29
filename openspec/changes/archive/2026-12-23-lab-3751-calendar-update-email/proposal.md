# Proposal

## Why

[LAB-3751](https://linear.app/protocollabs/issue/LAB-3751) stage 2: the backend emails members about new and changed events in the calendars they subscribe to, weekly by default, and each calendar can be set to Weekly, As it happens or Off. The pages must promise that email only while it goes out, and members need a way to set or stop it, from the settings page and from the email itself.

## What Changes

- While `GET /v1/irl/calendar-notifications` answers `inApp` and `email` true, the calendar texts that promise notices also promise a weekly email, and so does the intro's Subscribe step. `email` alone changes nothing. The "You're subscribed" toast drops the email part when the member turned all event emails off.
- `/settings/email` has an "Event Calendars" card while those emails go out: the "Event emails" switch, "For all calendars" (Mixed when the calendars differ) and one frequency per calendar.
- `/settings/email/calendar-updates/stop?token=…` is the email's unsubscribe page, for one calendar or all event emails. It reads the link on load and changes it only on a press, then offers the undo.

## Capabilities

### Modified Capabilities

- `event-calendars`: Follow, the notifications switch.
- `events`: the empty line of "Your calendars".
- `settings`: the Event Calendars card and the stop page.

## Impact

- `services/events/calendars.ts`, `components/page/events/calendars`, `components/page/events/all-events/YourCalendarsCard`.
- `app/settings/email`, `components/page/email-preferences`, `services/members` (settings hooks and the token service).
