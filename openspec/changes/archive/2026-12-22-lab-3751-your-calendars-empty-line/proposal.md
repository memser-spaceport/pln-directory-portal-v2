# Proposal

## Why

[LAB-3751](https://linear.app/protocollabs/issue/LAB-3751) / [LAB-3705](https://linear.app/protocollabs/issue/LAB-3705): the texts about calendars follow the backend's notifications switch, except the empty line of "Your calendars" on All Events, which waited for LAB-3750.

## What Changes

- With the switch on, that line is the prototype's and says what subscribing gives. Off, or when the list fails to load, it stays as it is.
- The Calendars intro's motion, ported with the card, is now stated and tested.
- The frontend's matcher runs on the case table it shares with the backend, so a drift fails a test. No behaviour changes.

## Capabilities

### Modified Capabilities

- `event-calendars`: the switch covers "Your calendars" on All Events; the intro's motion.
- `events`: the empty line of "Your calendars".

## Impact

- `services/events/calendars.ts`, `components/page/events/all-events/YourCalendarsCard`.
