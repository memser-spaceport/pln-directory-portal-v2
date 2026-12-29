## Context

- Hosts are `string[]` everywhere on the frontend today:
  - Drawer: `toEventDetail` (`services/events/event-drawer.mappers.ts:300`) joins `details.host` and `details.coHosts` names with `uniqueNames` (case-insensitive dedupe, first wins). When both are empty it falls back to `raw.hosts` (guest rows of members marked host).
  - All Events: `toAllEventsItem` (`services/events/all-events.service.ts:54`) and the looser `toPastEventItem` (`services/events/past-events.mapper.ts:87`) join `host` and `coHosts` names (exact-string dedupe). `hostLogo` is the main host's events-app logo.
  - Readers of `AllEventsItem.hosts`: `whoHosts` (`all-events.side.ts`), the Host filter facet and search (`all-events.filters.ts:171`, `:205`), `EventCard` ("By A & B" with generated marks).
  - The submit and edit Preview build an `EventDetail` from the form (`event-form-view.ts:180`) and render the same `EventSummary`.
- The drawer renders hosts in `HostNames` (`EventSummary.tsx:59`) as plain spans. `EventDrawer.module.scss` already has an unused `.hostLink`.
- "Who hosts" (`SideCards.tsx` `HostsCard`) is a list of full-row buttons; a press sets the Host filter. Each row shows `host.logo || getDefaultAvatar(name)` in a 28px rounded square.
- Links in the drawer already open in a new tab: the event page, the map and every attendee row (`AttendeesView.tsx:119`, `/members/<uid>`, `target="_blank"`). The embed is `/events/embed` on the LabOS origin inside another site's iframe, so a relative `/members/<uid>` with `target="_blank"` opens LabOS in a new tab.
- Backend contract (BE change `lab-3616-event-hosts`, design D1, on `origin/lab-3616` of `pln-directory-portal`):
  - List `GET /v1/irl/events`: `host: { name, logo, match } | null`, `coHosts: [{ name, match }]`.
  - Detail `GET /v1/irl/events/:uid`: `details.host: { name, logo, match } | null`, `details.coHosts: [{ name, logo, match }]`.
  - `match: { kind: 'member' | 'team', uid: string, image: string | null } | null`. One match or none: ties and hidden members/teams give `null`. The FE builds the URL.
- Design source: Polina's prototype at a5a2ea9c2 (`event-drawer-redesign/EventDrawer.tsx` lines 378–412, `EventDrawer.module.scss` `.hosts` … `.hostLink`, `hostDirectory.ts`). The prototype has no "Who hosts" link design: in `events-page-redesign` the Who hosts card was replaced by an "Event contributors" section on 2026-12-10.

## Goals / Non-Goals

**Goals:**

- One parsed host shape, `EventHost = { name: string; match: EventHostMatch | null }`, from all three mappers, tolerant of an older API.
- The drawer's "Hosted by" as the prototype draws it, with real data.
- "Who hosts" shows the match picture and gives matched hosts a way to their profile without losing the row's filter action.
- One analytics event for both surfaces.

**Non-Goals:**

- Event cards, "You're going" / "You went", Near you, profile event lists, the Host filter, search and the contributors page: no visible change (`EventCard` and the filters read `host.name`).
- Linking the detail's legacy `raw.hosts` fallback: those rows carry member uids, but the contract for links is `match`; they stay `match: null`.
- A feature flag: the change is additive and inert until the backend sends `match` (the Goal names no flag).

## Decisions

### D1. Types and parsing

- `services/events/event-drawer.types.ts`: `EventHostMatchResponse`, `EventHostMatch = { kind: 'member' | 'team'; uid: string; image: string | null }`, `EventHost = { name: string; match: EventHostMatch | null }`. `EventDetailsPartyResponse` gains `match?: EventHostMatchResponse | null`. `EventDetail.hosts: EventHost[]`.
- `services/events/all-events.types.ts`: list `host` and `coHosts` items gain optional `match`; `AllEventsItem.hosts: EventHost[]`. `hostLogo` stays.
- New `services/events/event-hosts.ts`:
  - `toHostMatch(value: unknown): EventHostMatch | null`: a record with `kind` of `member` or `team` and a non-empty string `uid`, else `null`; `image` is a non-empty trimmed string or `null`. Absent, `null` or malformed gives `null`, so an older API reads as "no match".
  - `uniqueHosts(entries: unknown[], { ignoreCase }): EventHost[]`: reads `name` and `match` from each record, trims names, drops empty ones, dedupes by name (first wins, host before co-hosts). The drawer passes `ignoreCase: true` and the two list mappers `false`, as each dedupes today, so no host name list changes.
  - `hostHref(match)`: `/members/<uid>` or `/teams/<uid>` (`encodeURIComponent(uid)`).
  - `hostImage(host)`: `match.image || getDefaultAvatar(host.name)`.
- `event-form-view.ts` (Preview) maps its names to `{ name, match: null }`.

Alternative considered: keep `hosts: string[]` and add a parallel `hostMatches` map on `AllEventsItem`. It would leave filters untouched, but two fields keyed by name drift, and the brief settled on `{ name, match }` objects. The cost is four readers changing `host` to `host.name`.

### D2. Drawer "Hosted by" (port of the prototype)

`HostNames` takes `hosts: EventHost[]` and an optional `onHostLink(kind)`. Markup is the prototype's, verbatim: each host in a `.host` span; `and ` before the last of two or more; a matched host is `<a className={hostLink} href={hostHref} target="_blank" rel="noreferrer">` holding `<img className={clsx(hostMark, kind === 'member' && hostMarkMember)} src={hostImage} alt="" width={20} height={20} />` and the name; an unmatched host is `<span className={hostName}>` (the prototype's `.hostText`; production already calls it `.hostName`); `.hostComma` after all but the last two; a real space between hosts. Copy stays "Hosted by".

SCSS from a5a2ea9c2, verbatim: `.hosts` becomes the wrapping flex row (`gap: 4px 6px`, `margin: 4px 0 0`), add `.host`, `.hostComma`, `.hostMark`, `.hostMarkMember`, and `.hostLink` gains `display: inline-flex; align-items: center; gap: 6px; white-space: normal`. Deviations, both deliberate:

- No `.hostMarkDark`. The prototype's `dark` flag is mock knowledge of which demo logos are white marks; the API has no such field. The real Protocol Labs team logo (`Team.logo` on dev) is a full-colour square tile, so it needs no dark tile.
- `.hostMark` for a team uses `object-fit: contain` on a white ground, as the production "Who hosts" mark and team lists do (`SideCards.module.scss` `.teamLogo`: "many are not square"). The prototype's `cover` would crop wide logos. A square logo looks the same either way. Members keep `cover`.

Match with `image: null`: the generated mark, `getDefaultAvatar(name)`, the rule the drawer's attendee rows, the going faces and "Who hosts" already use. It keeps the link.

Wiring: `EventSummary` gets `onHostLink?: (kind) => void` and passes it down; `EventDrawerView` passes a prop through; `EventDrawer` calls `analytics.onEventHostLinkClicked({ eventUid, source, kind })`. Preview call sites pass nothing (their hosts never match).

Embed: no special case. The link is relative and `target="_blank"`, as the embed's attendee rows already are, so it opens LabOS in a new tab and the framed page stays put.

### D3. "Who hosts" (decided with `ui-ux-pro-max`; no prototype)

- `HostSummary` gains `match: EventHostMatch | null`. `whoHosts` counts by name as today; a host's `match` is the first non-null match among its events (the backend gives the same answer for the same name).
- Picture: `match.image`, else the events-app `logo`, else `getDefaultAvatar(name)`. A member match draws the 28px mark as a circle (the people rule); everything else keeps the rounded square.
- Profile access: a trailing arrow link on matched rows only.
  - The row stays one `<button>` that sets the Host filter; a link cannot sit inside a button. The `<li>` becomes `position: relative`; the arrow is an `<a>` absolutely placed over the row's right end (32px wide, the row's full 40px height), `href={hostHref}`, `target="_blank"`, `rel="noreferrer"`, `aria-label="Open <name> profile"` and the same `title`. When any row has an arrow, every row's button gets 40px of right padding (the arrow plus its 8px inset), so counts line up; a card with no matched host keeps today's widths, so long names are not cut for nothing (found in the 1440px check: "Filecoin Foundation" truncated with the padding on every card).
  - Icon: the existing `ArrowUpRightIcon` at 16px, `--foreground-neutral-tertiary, #8897ae`, brand blue on hover and a visible focus ring. The row's hover background still covers the arrow area.
  - Rejected: the name as a link (the whole row is the filter today, so the name would change meaning by position); splitting the row into two buttons (doubles the controls for a 4-row card); a "View profile" text link (adds a line per row). The card shows only from 1200px, so touch reach is a lesser concern; 32×40 is close to the 44px target.
- Analytics: the arrow calls `onHostProfile(kind)` → `onEventHostLinkClicked({ kind, surface: 'who-hosts' })`. It records no `events-side-card-clicked`, since the row event means "filter by host" and the spec counts filter changes from it.

### D4. Analytics

`utils/constants.ts`: `EVENT_DRAWER_ANALYTICS.ON_EVENTS_HOST_LINK_CLICKED = 'events-host-link-clicked'` (kebab `{domain}-{context}-{action}`, as the ticket's metric names it). `analytics/events.analytics.ts`: `onEventHostLinkClicked(params: { kind: 'member' | 'team'; surface: 'drawer'; eventUid: string; source: EventDrawerSource } | { kind; surface: 'who-hosts' })` sending `kind`, `surface`, and `event_uid` and `source` from the drawer. No host name or uid.

## Risks / Trade-offs

- [The backend change is not deployed when the FE merges] → `toHostMatch` turns a missing field into `null`; the drawer and the card render exactly as today. A test feeds a response without `match`.
- [A broken or slow member photo or team logo URL] → `<img>` with fixed 20px / 28px boxes keeps layout; a broken image shows the browser's empty box. Same as the attendee rows today; no `onError` fallback added.
- [A team logo drawn as a white mark would vanish on white] → none seen on dev for the main host; Polina reviews on the feature env (open question below).
- [Mixed dedupe rules] → the drawer dedupes case-insensitively, the list exactly, as today. A test pins each.
- [Who hosts may now list a member] → the spec line "it lists organisations only" is replaced; the member's photo is round so it reads as a person.

## Migration Plan

Ship with or after the backend change on `lab-3616`. No flag, no data step. Rollback is a revert; the backend fields are additive.

## Open Questions

For Polina:

1. "Who hosts": the arrow link at the end of a matched row (D3) is our call; the prototype replaced this card with "Event contributors" on 2026-12-10. Keep the arrow, or wait for the contributors redesign (LAB-3627)?
2. Team mark in the drawer: `contain` on white (as "Who hosts" and team lists) instead of the prototype's `cover`. OK?
