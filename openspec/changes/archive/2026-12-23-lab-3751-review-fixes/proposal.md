# Proposal

## Why

[LAB-3751](https://linear.app/protocollabs/issue/LAB-3751) / [LAB-3705](https://linear.app/protocollabs/issue/LAB-3705): the code review and the design check of stage 1.

## What Changes

- The edit modal no longer says the owner gets notified once they turned the calendar's notices off.
- The empty state's title with the switch off is "Nothing here yet", without the full stop.
- The spec says the blue wash and the empty-state block show whatever the switch.
- Layout: the calendar header on a portrait tablet, the intro's height on phones, the empty state's text. No behaviour there.

## Capabilities

### Modified Capabilities

- `event-calendars`: the switch, "Your calendars" on the Calendars page, editing a calendar.

## Impact

- `services/events/calendars.ts`, `components/page/events/calendars`.
