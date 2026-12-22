# Proposal

## Why

[LAB-3705](https://linear.app/protocollabs/issue/LAB-3705): after a press on Subscribe it is not obvious what happened, above all on a phone, where "Your calendars" is usually off screen.

## What Changes

- A new subscription flies from the pressed button into "Your calendars" and lights it up, on All Events only, as in Polina's prototype.
- The toast has "Show", which scrolls there and plays the highlight again.
- No text changes; reduced motion gets the same result with nothing moving.

## Capabilities

### Modified Capabilities

- `event-calendars`: the subscribe motion and the toast's "Show".

## Impact

- `components/page/events/calendars/` (`subscribeMotion/`, `SubscribedToast`, `useCalendarFollow`, `CalendarModal`) and `components/page/events/all-events/YourCalendarsCard`.
