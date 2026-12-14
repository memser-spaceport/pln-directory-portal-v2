# Design

## Context

See proposal.md for why. The All Events page (`/events/all`) is `components/page/events/all-events/AllEventsPage.tsx` (~970 lines) and its parts, built in LAB-3247, LAB-3415 and LAB-3540. What exists and is reused:

- The sticky toolbar + focus pills (LAB-3550): `.controls` (`data-testid="events-sticky-controls"`) measured by `stuckHeight()` into `--events-controls-height`, which the List's date labels and the side calendar read. On phones `.controls` is `display: contents` and the pills stick with the Filters bar (`pinnedRef`).
- `<body>` is the page's scroller, not `window` (see `utils` scroll helpers / `backToTop`). Scroll listeners must listen on `document` with capture, as the prototype does.
- The rail: `railOpen` local state, set open in a layout effect (LAB-3540 section 0.3). The address holds filters, not the rail state.
- Data already on the client: upcoming events (server props), past events (`usePastEvents`, loaded after the page on Live & upcoming too), the viewer's going uids (`useMyUpcomingEventUids`) and went uids (`useMyPastEventUids`). Each event has `hosts: string[]`; the list API also returns `host.logo`, which `toAllEventsItem` drops today.
- `EventCover` (LAB-3540's two-shape cover) is used by `EventImage`, Week cards, map pins and the drawer thumbnail via one component, so swapping its drawing changes every place at once. `CityHeader` uses the same art for city tiles.
- Share menu (`ShareMenu.tsx`) builds the view link; the Embed dialog (`EmbedModal.tsx`) opens from it.
- `AllEventsHeader` holds "My Submissions" and "Submit an event"; `app/events/all/page.tsx` knows `signedIn` on the server.

The prototype `events-page-redesign` at `177331f0d` (`?head=white`) is the reference for markup, classes and values. Its `ShareViewBanner`, `SidePlaces`, `LocationRow`, `TodayRule`, past bar and `events-shared/CoverArt` are the parts to port. Per AGENTS.md, port the prototype's values verbatim and reuse production parts it already imports (`JobAlertShell`, `JobAlertBanner.module.scss`, `TeamNews` `.cat` pills, `useCopyToClipboard`, the team profile date tile).

## Goals / Non-Goals

**Goals:**

- Match the prototype on desktop (1440) and phone (390), per the seven acceptance criteria of LAB-3569.
- Three PRs into `lab-3569`, each shippable on the feature env on its own.
- No backend change; no new request on page load.

**Non-Goals:**

- Refactoring `AllEventsPage.tsx` beyond pulling the new parts into their own files.
- The prototype's review switches (`?mapDoor`, `?pastDoor`, `?head`, `?cityArt`) and mock-only parts (`MySubmissions`, `hostLogos.ts`, "18 members hosted or spoke").
- Making the focus area colours or cover palettes design-system tokens.

## Decisions

### D1. One sticky head block, measured once

Move the location pills into the existing sticky `.controls` block (desktop) and the phone pinned block, so there is still one measured height. Below 1024px, change the phone order with CSS (`order`) so the pill rows sit above the Filters bar, and pull the tabs up under the navbar with a negative `top` (prototype: `top = 56 - tabsHeight`). The "slide away on scroll down" is a `top` change only (prototype's `collapsed` logic: down by more than 4px → collapse to `56 - bar.offsetTop`; up by more than 4px or `scrollTop < 40` → expand). Height never changes, so `--events-controls-height` stays valid and nothing in the list jumps. Write `top` to a CSS variable on the block from the scroll handler (rAF-throttled), not to React state on every scroll event, to avoid re-rendering the page on scroll.

_Alternative:_ a second sticky element for the pill rows. Rejected: two sticky blocks need two measurements and fight over `top` on phones; LAB-3550 already went to one block for this reason.

### D2. White head

A `headWhite`-style modifier on the page root (prototype `.pageHeadWhite`): title, toolbar and pill rows on `#fff` with the page's grey from the list down. Always on in production (no param).

### D3. Location pills are the City filter

`LocationPills` reads and writes `city` through the existing filter store (`encodeMulti`), exactly like `FocusPills` writes `focus`. Counts come from the tab's events after every other filter except City (the same facet rule the rail uses), excluding online events. Chips: drop `city` from `appliedChips` the way `focus` is dropped. "More filters" count = applied filters minus `focus` and `city`. `events-filters-applied` already fires for any store change, so analytics follow; add `from: 'pill'` to `events-city-selected` when the result is a single city.

### D4. Submit an event in the sticky bars, signed-in only

Move the link out of `AllEventsHeader` into `EventsToolbar` (from 1024px) and the phone Filters bar, as the DS filled primary button classes on the `<a>` (prototype `SubmitEventLink`). `AllEventsPage` already receives `signedIn`; render nothing when false. Keep `onSubmitClick` → `onSubmitEventButtonClicked`. Header keeps "My Submissions".

### D5. Rail closed by default

Drop the layout effect that opens the rail. Rename the toolbar button label to "More filters" and change its badge to the D3 count. The phone sheet button uses the same count.

### D6. Past above today lives in ListView

`ListView` gets `pastInline` (the matching past events, newest 10, from the same `pastMatching` the Past tab uses) and renders the bar, the unfolded past (oldest first, `past` card style), and `TodayRule`. Scrolling uses `scrollIntoView({ block: 'center' })` on the rule after unfold; folding from the rule keeps the live list's on-screen top (read before, correct `document.body.scrollTop` in a layout effect after). The "tabs follow the scroll" state (`listPast`) is page state reported by ListView, used only for the tab's selected look; it never writes `when`. Past cards: an `EventCard` `past` variant (dashed border, transparent fill, `filter: grayscale(1)` + reduced opacity on the picture), also used on the Past tab.

_Alternative:_ the Past-tab door (`?pastDoor=tab`). Rejected by the user's choice; the prototype's default is the inline past.

### D7. Side column: SidePlaces

Replace `NearYouCard`'s single slot with a `SideColumn` holding `GoingCard`, `NearYouCard` (add the pin glyph to its heading) and `HostsCard`. Under 1200px render `GoingCard` + `NearYouCard` above the list (no Hosts), as the prototype's `sideInline`. Going events: upcoming items whose uid is in `goingUids` (already adjusted for the viewer's in-page changes), sorted by start; "You went": past items in the went uids, newest first. Profile link: `/members/<viewerUid>` (the profile's Events section lists them).

Hosts: compute from upcoming + loaded past events with `startDate >= today - 1 year`, counting each name in `hosts`. Keep the host's logo by extending `AllEventsItem` with `hostLogo: string | null` (from `row.host.logo`) and building a name → logo map; co-hosts and hosts without a logo use `getDefaultAvatar(name)`. Show when at least 2 hosts have count ≥ 2; render top 4. A row sets `host` to that name alone. Before past events load, count upcoming only (the card may appear or grow when they arrive; acceptable, it is below the fold of the side column).

### D8. Share banner

New `ShareBanner` ported from `ShareViewBanner`, using production `JobAlertShell` + `JobAlertBanner.module.scss` classes and `useCopyToClipboard`. Its link is the Share menu's link builder, extracted to a shared function if it is not already one. Scope text: the applied filters' chip labels including focus areas and cities (prototype `appliedChips(params, true)`). Shown when the applied filter count (all filters, D3 not applied) is > 0 and not in the embed.

### D9. Covers

Port `CoverArt` into `components/page/events/EventCover/EventCover.tsx`, keeping its public props so every caller switches at once. Palettes: replace `FOCUS_AREA_COVERS` `[base, shape]` with `[deep, mid, light]` per area (D9 values are in the spec) and the banners' `BRAND_SETS`. The seeded RNG must be deterministic on server and client (same `seed` string) so SSR and hydration match; `useId` keeps SVG filter ids unique. `CityHeader` keeps its LAB-3540 art: split the city art out of `EventCover` first if they share code.

### D10. PR slices

1. **Head** (D1–D5): sticky block with location pills, phone collapse, white head, Submit, More filters. Spec: page header, toolbar and filters, focus pills, chosen city, sticky head, location pills.
2. **List** (D6–D7): past above Today, past card style, You're going, Who hosts, Near you pin and placement. Spec: recent past, You're going, Who hosts, Near you, List view.
3. **Share + covers** (D8–D9) and the remaining analytics. Archive the change in this PR.

Each PR updates its tests; the OpenSpec change is archived in the last one.

## Risks / Trade-offs

- [Scroll handler cost on phones] → rAF-throttle, write a CSS variable, no React state per frame; only cross the 4px threshold toggles state.
- [Hosts data is thin; LAB-3571 open] → the ≥2 hosts with ≥2 events threshold hides the card; one constant to tune when LAB-3571 answers.
- [Host names vary ("Protocol Labs" vs "Protocol Labs Inc.")] → counted as written, as the Host filter does; no merging.
- [Inline past makes the List longer above the fold] → it is folded by default; the unfold lands the Today rule mid-screen.
- [CoverArt's SVG filters (blur, turbulence) are heavier than LAB-3540's] → covers only render for events without a photo, and List images already load near the screen only; check scroll performance on a mid phone in the env.
- [`AllEventsPage.tsx` keeps growing] → new parts go in their own files (`LocationPills`, `SideColumn/*`, `ShareBanner`, `TodayRule`, `useStickyHead`).
- [White head vs grey is a review variant] → Polina confirms in design review on the env.

## Migration Plan

FE only, behind the existing `NEXT_PUBLIC_SHOW_EVENTS_PAGE_V2` / `SHOW_EVENT_DRAWER` flags. Deploy `lab-3569` to its feature env after each merged slice. Rollback: revert the merge of `lab-3569` into develop; no data or URL changes (old links with `?city=` keep working, now as pills).

## Open Questions

- The "Who hosts" threshold (2 hosts with 2+ events) may change after LAB-3571 reports the real repeat-host coverage. One constant.
