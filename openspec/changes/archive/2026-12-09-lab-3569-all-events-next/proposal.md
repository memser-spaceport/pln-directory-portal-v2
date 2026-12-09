# Proposal

## Why

Goal [LAB-3569](https://linear.app/protocollabs/issue/LAB-3569): members should find, submit and share events faster on All Events (`/events/all`). The design is done ([LAB-3575](https://linear.app/protocollabs/issue/LAB-3575), Polina); the build is [LAB-3576](https://linear.app/protocollabs/issue/LAB-3576). The prototype `events-page-redesign` at commit `177331f0d` (PR #3832, merged 2026-12-08), opened with `?head=white`, is the spec. It follows LAB-3540 (on develop since #3814).

## What Changes

- **Sticky head.** The toolbar, the phone Filters bar, the focus area pills and a new row of **location pills** stick under the navbar as one block. The title, toolbar and pill rows sit on white (the prototype's `?head=white`). On phones and tablets (below 1024px) the pill rows sit above the Filters bar and slide away while the visitor scrolls down; scrolling up brings them back.
- **Location pills.** "All locations", then the cities with events in the tab on show, busiest first, each with its count; the first six show and "+N cities" shows the rest. A pill and the rail's City filter are one selection (`?city=`). Online events have no city. A picked city no longer shows as a chip.
- **Submit an event** leaves the header and becomes a filled blue button in the sticky bars: at the end of the toolbar from 1024px, in the Filters bar below it. **Signed-in members only** (the backend accepts a submission from any signed-in member). "My Submissions" stays in the header.
- **Filters start closed**, behind "More filters". Its badge counts only the filters the two pill rows don't show. (Reverses LAB-3540 section 0.3.)
- **Past above Today.** On Live & upcoming, a dashed bar above the List ("Show the 10 most recent past events") unfolds the most recent past events above a "Today · Dec 8" rule and scrolls the rule to mid-screen. Past cards are grey and dashed with a grey picture. The rule carries "Hide past events". The Past tab stays, headed by the same rule.
- **Side column** (List, from 1200px, under the side calendar; above the list below 1200px): **"You're going"** ("You went" on Past) with up to 3 events and a link to the member's profile; **Near you** gains a pin icon; **"Who hosts"**: the hosts with the most events from a year ago on, top 4, each row filtering the page by that host, with "See all contributors" to `/events/contributors`. The card hides when fewer than 2 hosts have 2 or more events.
- **Share banner.** While any filter is applied, a banner (the job board's filtered-view banner) says "Share these events with their filters." with the filters in words, "Embed" and "Copy link". The link is the toolbar Share menu's link.
- **3D-shape covers.** Events without a photo get the new cover: a tone-on-tone wash, blurred blobs, grain and one big cropped figure (arch, ring, four-leaf, quarter swoosh, or a single cube seen from its corner), seeded by the event uid, coloured by focus area. Replaces the LAB-3540 two-shape cover wherever it shows.

Built as three sequential PRs into `lab-3569`: (1) sticky head, location pills, Submit, More filters, phone hide, white head; (2) past above Today and the side column; (3) share banner and covers.

## Out of scope

- The prototype's review switches other than the head: Map stays in the view switch (no "More views" menu, `?mapDoor`), and the past unfolds above Today (no `?pastDoor=tab` variant).
- The prototype's My Submissions page (`?page=mine`): production already has `/events/mine` and its header link.
- People in "Who hosts": the event data names hosts and co-hosts only (teams and organisations). The prototype's hard-coded host logos: we use the host logo the events list already returns.
- The contributors page redesign; following a set of filters; filters inside the embed.
- Backend changes. Every part reads data the page already loads.
- The embed: it keeps its current view-only layout (no pill rows, side column, banner or Submit).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `events`: All Events' header, toolbar and filters, focus area pills (now one sticky block with location pills), Near you, Share, the List view and its covers, Live & upcoming and Past (the past above Today), and analytics change. New requirements for the location pills, the past above Today, "You're going", "Who hosts" and the share banner.

## Impact

- Code: `components/page/events/all-events/*` (AllEventsPage, AllEventsHeader, EventsToolbar, ListView, EventCard, NearYouCard, SideCalendar, AllEventsFilters), `components/page/events/focus-areas/FocusPills*`, `components/page/events/EventCover/*`, `services/events/all-events.service.ts` and `all-events.types.ts` (keep the host logo), `services/events/all-events.filters.ts`, `analytics/events*.analytics.ts`, `utils/constants.ts`.
- Reused production parts: `JobAlertShell` and `JobAlertBanner.module.scss` (banner chrome), `TeamNews` pill classes, `useCopyToClipboard`, the Embed dialog, `useMyUpcomingEventUids` / `useMyPastEventUids`, `usePastEvents`.
- Tests under `__tests__/page/events/` and `__tests__/services/events/`.
- Spec: `openspec/specs/events/spec.md`.
- No API, dependency or flag change. The page stays behind `NEXT_PUBLIC_SHOW_EVENTS_PAGE_V2` and `SHOW_EVENT_DRAWER` as today.
