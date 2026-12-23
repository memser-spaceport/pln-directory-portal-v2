# Proposal

## Why

[LAB-3751](https://linear.app/protocollabs/issue/LAB-3751): the owner of a calendar gets notices about its events, and had no way to turn them off. The notices link to an event on All Events, and just opening All Events marked every one of them as read.

## What Changes

- While calendars notify, the owner has Subscribe / Subscribed on their own calendar: its page and "Your calendars" on the Calendars page. Off, nothing changes.
- A notice that links to an event on All Events is read when that event is open, not when the page is.
- A link to an event pressed while All Events is open, such as a notice in the bell, opens that event. It only changed the address.

## Capabilities

### Modified Capabilities

- `event-calendars`: the owner's Subscribe; the notices about calendar events.
- `events`: a link to an event pressed on All Events.

## Impact

- `components/page/events/calendars`, `services/events/hooks/useEventCalendars.ts`, `providers/PushNotificationsProvider`, `components/page/events/all-events/AllEventsPage.tsx`.
