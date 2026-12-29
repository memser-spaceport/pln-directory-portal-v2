## Why

LAB-3667 (Goal LAB-3663, Events Calendars): members and visitors need a page that lists the calendars they can follow, and a page for each focus area and each custom calendar, with Follow, Share and the owner's Edit and Delete.

## What Changes

- `/events/calendars`: Your calendars, Focus areas (four cover cards) and Cities (every city with upcoming events, the member's city first as "Near you").
- `/events/calendars/focus-areas/<slug>` and `/events/calendars/<uid>`: one calendar page with a header card, Live & upcoming | Past and the List; no filter rail, pills, side pane or contributors.
- Visibility read on the server with the viewer's token; metadata names a custom calendar only when it is open to anyone with the link; custom calendars are never indexed.
- Share on a calendar page: Copy link, Embed on a website with the calendar's filters.
- Analytics: the two page views, Copy link and Embed opened; follow events carry where the press was.
- All behind `NEXT_PUBLIC_SHOW_EVENT_CALENDARS`.

## Capabilities

### New Capabilities

### Modified Capabilities

- `event-calendars`: adds the Calendars page, the calendar pages, their visibility, metadata, Share and analytics.

## Impact

`app/events/calendars/**`, `components/page/events/calendars/**`, `services/events/calendars.server.ts`, `services/events/calendar-metadata.ts`, `analytics/event-calendars.analytics.ts`, `utils/constants.ts`, `ShareMenu` (an optional trigger class).
