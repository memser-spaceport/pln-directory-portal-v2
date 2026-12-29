## Why

An event's host is a name someone typed, so it shows as plain text even when that name is a team or a member in the directory ("we have like 56 events hosted by Protocol Labs but you cannot click on it", Vova, Dec 10 standup). The backend now matches each host and co-host name to one visible member or team (LAB-3637, backend change `lab-3616-event-hosts`). This change shows that match: the photo or logo, and a link to the profile.

Linear: [LAB-3639](https://linear.app/protocollabs/issue/LAB-3639) (FE half of Goal [LAB-3616](https://linear.app/protocollabs/issue/LAB-3616), R6 to R11). Design: Polina's prototype `prototypes/entries/event-drawer-redesign` (`EventDrawer.tsx` hosts block, `hostDirectory.ts`, `EventDrawer.module.scss`), commit a5a2ea9c2.

## What Changes

- Read the new `match` (`{ kind: 'member' | 'team', uid, image }` or `null`) on the list (`host`, `coHosts[]`) and detail (`details.host`, `details.coHosts[]`) responses. A missing `match` (an older backend) reads as `null`.
- Event hosts become `{ name, match }` objects in the drawer event and in the All Events item, deduped by name as today.
- Event drawer, "Hosted by": a matched host shows a 20px mark (team logo as a rounded square, member photo as a circle) and its name as a link to `/members/<uid>` or `/teams/<uid>`, opening in a new tab. An unmatched host stays plain text with no image. A match with no image uses the generated mark (`getDefaultAvatar(name)`). The line becomes the prototype's wrapping row ("A and B", "A, B and C", the comma hanging on the name before it).
- The embed's drawer gets the same links; they open LabOS in a new tab, as its attendee rows already do.
- All Events "Who hosts": a matched host's row shows the match image in place of the events-app logo (a member's photo round, a team's logo square). The row press still sets the Host filter. A matched row adds a small arrow link at its end that opens the profile in a new tab.
- New PostHog event `events-host-link-clicked` with `kind` and `surface` (`drawer` or `who-hosts`), plus `event_uid` and `source` from the drawer.
- The events spec changes: the drawer's "Hosts are names, not links" and "Who hosts" (it may now list members, and a matched row links out).

Out of scope:

- Event cards (List, Week, map lists), "You're going" / "You went", Near you, and the member and team profile event lists: unchanged.
- The submit and edit forms and their Preview (hosts there have no match, so they stay text), the Host filter and search (still by name), the contributors page.
- Calendar subscribe (LAB-3616 R2 to R5), no RSVP in embeds (R1) and host-as-going (R12 to R14): other subtasks.
- The detail response's legacy `hosts` (guest rows) fallback: it stays plain text.
- Any backend work; the matching rules (exact name, one match only, visible members and teams) belong to LAB-3637.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `events`: the drawer shows matched hosts with an image and a profile link; "Who hosts" uses the match image and adds a profile link; a new analytics event for host link presses.

## Impact

- Services: `services/events/event-drawer.types.ts`, `services/events/all-events.types.ts` (response and view types), `services/events/event-drawer.mappers.ts`, `services/events/all-events.service.ts`, `services/events/past-events.mapper.ts`, `services/events/event-form-view.ts`, `services/events/all-events.side.ts`, `services/events/all-events.filters.ts`, a new `services/events/event-hosts.ts` (match parsing and profile href), fixtures.
- Components: `components/page/events/EventDrawer/EventSummary.tsx` and its module SCSS, `EventDrawerView.tsx`, `EventDrawer.tsx`; `components/page/events/all-events/SideCards/SideCards.tsx` and its SCSS, `AllEventsPage.tsx`; `EventCard.tsx` (reads names only, no visible change).
- Analytics: `analytics/events.analytics.ts`, `utils/constants.ts`.
- Spec: `openspec/specs/events/spec.md`.
- API: none new. Works before and after the backend change ships.
