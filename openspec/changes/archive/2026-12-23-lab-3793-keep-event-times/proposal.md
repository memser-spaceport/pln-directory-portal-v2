# Proposal

## Why

[LAB-3793](https://linear.app/protocollabs/issue/LAB-3793): a date change in the event form reset the times to 12:00 AM and 11:45 PM. In the edit form, a moved event lost its times, and the wrong time was saved and sent to calendar subscribers.

## What Changes

- A date change keeps the start and end times that the person picked. In the edit form, the stored times count as picked.
- The default times (12:00 AM, and 23:45 for a one-day end) apply only while no time is picked. A reset to the defaults clears the picked times.
- On one day, a kept end at or before the start shows 23:45 with a note. The picked end comes back when the dates or the start time allow it.
- A 23:45 start on one day leaves no later end. The form shows "End date must be after start date" and sends nothing.
- An end equal to the start now fails the check on a new event, and on an edited event whose dates or times differ from the loaded ones. An event stored with an equal end still saves while its dates and times stay as loaded. An end before the start always fails.

## Capabilities

### Modified Capabilities

- `events`: the "Start and end" requirement.

## Impact

- `services/events/event-form.ts`, `services/events/event-form-view.ts`, `services/events/event-submission.types.ts`, `components/page/events/event-form/DatesSection.tsx`, `EventForm.tsx`, `EventFormContext.tsx`.
