## 1. Host types and parsing

- [x] 1.1 Add `EventHostMatchResponse`, `EventHostMatch` and `EventHost` to `services/events/event-drawer.types.ts`; add optional `match` to `EventDetailsPartyResponse`; change `EventDetail.hosts` to `EventHost[]`.
- [x] 1.2 In `services/events/all-events.types.ts`, add optional `match` to the list `host` and `coHosts` items and change `AllEventsItem.hosts` to `EventHost[]` (`hostLogo` stays).
- [x] 1.3 Add `services/events/event-hosts.ts` with `toHostMatch`, `uniqueHosts(entries, { ignoreCase })`, `hostHref` and `hostImage` (design D1).
- [x] 1.4 Use `uniqueHosts` in `toEventDetail` (ignore case; the `raw.hosts` fallback gets `match: null`), `toAllEventsItem` and `toPastEventItem` (exact names); map Preview names in `event-form-view.ts` to `{ name, match: null }`.
- [x] 1.5 Change the readers to names only: `all-events.filters.ts` (Host facet, search), `EventCard.tsx` ("By A & B" and its marks); update `EventDrawer.fixtures.ts` and `all-events.fixtures.ts`.
- [x] 1.6 Tests in `__tests__/services/events/`: a new `event-hosts.test.ts` (`toHostMatch` accepts member and team, turns a missing, `null`, unknown `kind`, empty `uid` or empty `image` into `null` or `image: null`; `hostHref` builds `/members/<uid>` and `/teams/<uid>`); `event-drawer-mappers.test.ts` (host and co-host matches kept in order, case-insensitive dedupe keeps the first, a response with no `match` gives `match: null`, the `raw.hosts` fallback has no match); `all-events.service.test.ts` and `past-events.service.test.ts` (list `host` and `coHosts` matches, a missing field reads as `null`, a malformed one in a past row is skipped); `all-events.filters.test.ts` (Host facet and search still by name); `event-form-view.test.ts` (Preview hosts have no match).

## 2. Drawer "Hosted by"

- [x] 2.1 Rewrite `HostNames` in `EventSummary.tsx` as the a5a2ea9c2 prototype block (design D2): `.host` spans, `and ` before the last, hanging comma, real spaces; a matched host is a new-tab link to `hostHref` with a 20px mark (`hostImage`, round for a member); an unmatched host is the `.hostName` span. Add `onHostLink?: (kind) => void` to `EventSummary`.
- [x] 2.2 Port the SCSS from a5a2ea9c2 into `EventDrawer.module.scss`: `.hosts` flex row with `margin: 4px 0 0`, `.host`, `.hostComma`, `.hostMark`, `.hostMarkMember`, and the `.hostLink` additions. Team marks use `object-fit: contain` on white; no `.hostMarkDark` (design D2). Keep every token's fallback.
- [x] 2.3 Pass the callback through `EventDrawerView` to `EventSummary`; in `EventDrawer`, call `analytics.onEventHostLinkClicked({ surface: 'drawer', eventUid, source, kind })`.
- [x] 2.4 Tests in `__tests__/page/events/event-summary-details.test.tsx` (or a new `event-drawer-hosts.test.tsx`): a team host and a member co-host render links with `href` `/teams/<uid>` and `/members/<uid>`, `target="_blank"`, an `img` each, the member's with the round class; a matched host with `image: null` shows the generated mark (`data:` URI) and keeps its link; an unmatched host and every host of a response without `match` are text with no `img` and no link; "A and B" and "A, B and C" read the same as today (`textContent`); Preview from the form shows no host link; `onHostLink` gets the kind on a press.
- [x] 2.5 Test in `__tests__/page/events/events-embed-route.test.tsx` (or the drawer test with `embed`): in the embed drawer a matched host is a link with `target="_blank"` to the LabOS profile path.

## 3. "Who hosts"

- [x] 3.1 Add `match` to `HostSummary` and set it in `whoHosts` from the first non-null match of that name; keep counts, order and the cut-offs.
- [x] 3.2 In `HostsCard`, draw `match.image || logo || getDefaultAvatar(name)`, round for a member; on a matched row add the absolutely placed arrow link (`ArrowUpRightIcon`, `aria-label` and `title` "Open <name> profile", new tab, `hostHref`) with `onHostProfile?: (kind) => void`; give every row button the right padding when any row has an arrow (design D3). Styles in `SideCards.module.scss` with token fallbacks and a visible focus ring.
- [x] 3.3 Wire `onHostProfile` in `AllEventsPage.tsx` to `analytics.onEventHostLinkClicked({ surface: 'who-hosts', kind })`; the row press keeps `onEventsSideCardClicked({ card: 'hosts', action: 'host' })` and the filter.
- [x] 3.4 Tests: `__tests__/services/events/all-events-side.test.ts` (a host's match comes from any of its events, an unmatched host has `match: null`); `__tests__/page/events/all-events-side-cards.test.tsx` (a matched team shows its match image over the events-app logo, a member's mark is round, the arrow link has the name, `href` and `target="_blank"`, pressing it does not call `onPickHost`, an unmatched row has no arrow); `__tests__/page/events/all-events-host-filter.test.tsx` (pressing a matched row still sets `host=`).

## 4. Analytics

- [x] 4.1 Add `ON_EVENTS_HOST_LINK_CLICKED: 'events-host-link-clicked'` to `EVENT_DRAWER_ANALYTICS` in `utils/constants.ts` and `onEventHostLinkClicked` to `analytics/events.analytics.ts` (design D4): `kind`, `surface`, and `event_uid` + `source` from the drawer only; no host name or uid.
- [x] 4.2 Test in `__tests__/services/events/event-drawer-analytics.test.ts`: both payloads, and no `events-side-card-clicked` from the arrow.

## 5. Spec, checks and review

- [x] 5.1 Confirm each new test fails on the base code (revert the change it covers, run it, restore).
- [x] 5.2 Run the touched tests with `npx jest <files>`, then `npm run test`; report failures that exist on the base separately.
- [x] 5.3 Run `npm run lint` on the touched files, `npx prettier --check` on them, and `npx tsc --noEmit` (compare with the base for pre-existing errors).
- [x] 5.4 Run `openspec validate lab-3616-event-host-links --strict --json` and `openspec validate events --type spec --strict --json`; report only issues the base spec does not have.
- [x] 5.5 Check the drawer at 390px and 1440px with a matched team, a matched member, a match with no image and an unmatched host (wrapping, comma, marks); check "Who hosts" at 1440px (arrow, focus ring, hover). Use mocked responses until the backend change is on the feature env.
- [x] 5.6 Archive the change into `openspec/specs/events/spec.md` in the same PR as the code.
