# Proposal

## Why

[LAB-3705](https://linear.app/protocollabs/issue/LAB-3705): members should know what a calendar gives them before they create or subscribe to one. [LAB-3751](https://linear.app/protocollabs/issue/LAB-3751) adds in-app notices about new and changed events, behind a backend switch.

## What Changes

- The pages read the backend's switch on the server; every text, the bell on Subscribe and the intro follow it. Off, or unreadable, nothing is promised.
- On: Polina's texts, an intro on the Calendars page, a bell on Subscribe, a second sentence in the toast.
- Always: the prototype's empty state and background on the Calendars page.

## Capabilities

### Modified Capabilities

- `event-calendars`: the notifications switch, the intro and the texts.

## Impact

- `services/events/calendars.ts` (`calendarTexts`), `services/events/calendar-notifications.server.ts`, `components/page/events/calendars/`, and the routes `/events/all` and `/events/calendars`.
- Needs `GET /v1/irl/calendar-notifications` from the backend; without it the switch counts as off.
