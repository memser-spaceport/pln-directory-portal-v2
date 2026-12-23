# Proposal

## Why

[LAB-3751](https://linear.app/protocollabs/issue/LAB-3751) stage 2: the backend sends one email a day to members whose subscribed calendars had events added, moved or removed. The pages must promise that email only while it goes out, and members need a way to turn it off.

## What Changes

- While `GET /v1/irl/calendar-notifications` answers `inApp` and `email` true, the calendar texts that promise notices also say "one email a day with updates", and so does the intro's Subscribe step. `email` alone changes nothing.
- `/settings/email` has a "Calendar updates" switch while those emails go out.
- `/settings/email/calendar-updates/stop?token=…` is the email's unsubscribe page, the activation emails' stop page with its own route and words.

## Capabilities

### Modified Capabilities

- `event-calendars`: Follow, the notifications switch.
- `events`: the empty line of "Your calendars".
- `settings`: the Calendar updates switch and the stop page.

## Impact

- `services/events/calendars.ts`, `components/page/events/calendars`, `components/page/events/all-events/YourCalendarsCard`.
- `app/settings/email`, `components/page/email-preferences`, `services/members` (settings hooks and the token service).
