## Why

Members want to keep a view of All Events (a focus area, a city, or a mix with hosts and topics) and come back to it. LAB-3663 makes such a view a calendar a member can make, share and follow. The backend (LAB-3664) stores calendars and follows; this change is the frontend base and the All Events surfaces.

Linear: [LAB-3666](https://linear.app/protocollabs/issue/LAB-3666), Goal [LAB-3663](https://linear.app/protocollabs/issue/LAB-3663). Design: Polina's prototype `prototypes/entries/events-page-redesign` (commit a5a2ea9c2).

## What Changes

- New flag `NEXT_PUBLIC_SHOW_EVENT_CALENDARS`; off, All Events is unchanged.
- Calendars API service and React Query hooks (mine, one, create, update, delete, follow, unfollow; follows change at once and roll back).
- Helpers: count and next date with All Events' filter, filters summary, focus area descriptions, visibility options, same-filters, calendar addresses.
- All Events: a header for focus areas and cities (Follow, Save as calendar, Saved as), Follow on the city header, the "Your calendars" card, "Save as calendar" beside the chips, and the create / edit / delete modal.
- PostHog events for create, edit, delete, follow, unfollow and Save opened; the card's presses use `events-side-card-clicked`.

Out of scope: the Calendars pages themselves (LAB-3667), curated calendars, alerts.

## Capabilities

### New Capabilities

- `event-calendars`: calendars, follows and the calendar modal.

### Modified Capabilities

- `events`: the city header, the List's side cards, the analytics list, and the new view header, card and chips link.
