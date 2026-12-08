# Tasks

Three PRs into `lab-3569`, one per group 1–3 (design D10). Branch each from fresh `origin/lab-3569`: `lab-3569-head`, `lab-3569-list`, `lab-3569-share`. Reference: prototype `events-page-redesign` at `177331f0d`, opened with `?head=white`.

## 1. Sticky head, location pills, Submit, More filters (PR 1)

- [x] 1.1 Add `LocationPills` (port of the prototype's `LocationRow`): "All locations" with pin, cities by count then name from the tab's in-person/hybrid events after all filters but City, first 6 + "+N cities", picked city always shown, writes `city` via the filter store; `aria-pressed` on each pill. Verify with a new test in `__tests__/page/events/` covering order, counts, "+N cities", a picked 7th city and online exclusion.
- [x] 1.2 Render the location pills under the focus pills in List, Calendar and Map, inside the sticky `.controls` block (desktop) and the phone pinned block; none in the embed. Verify the existing all-events page tests still pass and a test asserts the row is absent with `embed`.
- [x] 1.3 Drop `city` from the closed-rail chips (as `focus` is dropped), keep City in the rail synced with the pills, and make a picked city in Calendar/Map show as its pill instead of a chip. Verify with a chip test: `?focus=FA4&city=Lisbon&mode=Online` shows only the "Online" chip.
- [x] 1.4 Rail closed on load (remove the open-on-mount layout effect); the toolbar button reads "More filters" with a badge counting applied filters minus `focus` and `city`; the phone Filters button uses the same count. Verify with tests for the closed default, open/close toggling and the badge count of 1 for the 1.3 URL.
- [x] 1.5 Move "Submit an event" out of `AllEventsHeader` into the end of the toolbar (≥1024px) and the phone Filters bar, as the DS filled primary button classes on the link, with the plus; render only when `signedIn`; keep `onSubmitEventButtonClicked`, same-tab vs new-tab by `EVENTS_LOCAL_SUBMIT`; keep "My Submissions" in the header. Verify with tests: signed out → no Submit and no My Submissions; signed in → Submit with the right href/target in the toolbar.
- [x] 1.6 White head: title, toolbar and pill rows on white, list on the page's grey (prototype `.pageHeadWhite`). Verify visually at 1440 and 390 against the prototype with `?head=white`.
- [x] 1.7 Phone/tablet (<1024px) sticky behaviour (`useStickyHead`): pill rows above the Filters bar via CSS order; tabs pulled under the navbar; on scroll down >4px the block's `top` moves so only the Filters bar stays, on scroll up >4px or near the top it returns; `top` written as a CSS variable, rAF-throttled, listening on `document` scroll with capture (`<body>` scrolls). Replace `--events-controls-height` with the measured `--events-stuck` (the block's resting bottom) for the date labels, the side calendar and the scroll targets; add a shadow once stuck. Verify with a unit test of the collapse rule (down/up/threshold/top) and by scrolling in Chrome at 390px: no list jump.
- [x] 1.8 Analytics: `events-city-selected` gains `from: 'pill'` when a location pill leaves exactly one city. Verify with an analytics test.
- [x] 1.9 Check this group's work against the delta's scenarios (page header, toolbar and filters, focus pills, chosen city, sticky head, location pills); the main spec changes at archive in PR 3. Run `npm run lint`, `npx tsc --noEmit`, and `npx jest __tests__/page/events __tests__/services/events`; all pass.

## 2. Past above Today and the side column (PR 2)

- [x] 2.1 `EventCard` past style (dashed border, no fill, greyed picture/cover, greyed date label) used for the unfolded past and on the Past tab. Verify with a class assertion test and visually against the prototype.
- [x] 2.2 `TodayRule` ("Today · <Mon D>", separator with `aria-label`, optional "Hide past events") and the past bar in `ListView`: label rules (10 most recent / N / the past event), hidden before load, on failure, with no match, on Past, in Calendar, Map and the embed; unfold renders the newest ≤10 matching past events oldest first above the rule, scrolls the rule to centre; fold from the rule keeps the live list's on-screen top. Verify with tests for the labels, the hidden cases and the order; check the scroll behaviour in Chrome.
- [x] 2.3 Past tab starts with the Today rule (no hide control). Verify with a test.
- [x] 2.4 Tabs follow the scroll: while the unfolded past reaches the top of the list, Past shows selected without writing `when`; Live & upcoming then scrolls the live list under the head. Verify with a test that the address is unchanged, and in Chrome.
- [x] 2.5 `events-past-unfolded` with `count` on unfold (constant in `utils/constants.ts`, function in `analytics/events.analytics.ts`). Verify with an analytics test.
- [x] 2.6 `SideColumn` from 1200px: "You're going" / "You went" (tick, ≤3 date-tile rows, "See on your profile" / "All N on your profile" → `/members/<viewerUid>`), Near you (add the pin; keep Change / Add location / dialog), "Who hosts"; below 1200px "You're going" + Near you above the list, no Who hosts. Verify with tests for signed out, 0/1/4 going, You went order on Past, and the below-1200 placement.
- [x] 2.7 Keep the host logo: add `hostLogo` to `AllEventsItem` from `row.host.logo` in `toAllEventsItem`; compute Who hosts from upcoming + loaded past events starting within the last year, top 4 by count then name, shown only when ≥2 hosts have ≥2 events (one exported constant); row → `host` filter set to that host alone; logo fallback `getDefaultAvatar`; "See all contributors" → `/events/contributors`. Verify with service and component tests for the counting window, the threshold and the host filter write.
- [x] 2.8 `events-side-card-clicked` with `card` and `action` for You're going / You went / Who hosts presses. Verify with an analytics test.
- [x] 2.9 Run `npm run lint`, `npx tsc --noEmit`, `npx jest __tests__/page/events __tests__/services/events`; all pass.

## 3. Share banner and covers (PR 3)

- [ ] 3.1 `ShareBanner` (port of `ShareViewBanner`) with `JobAlertShell` + `JobAlertBanner.module.scss`, "Share these events with their filters.", "The link opens this view: <labels joined ' · '>.", Embed (opens the Embed dialog) and Copy link (`useCopyToClipboard`, "Link copied" with a tick, `aria-live`); shown in List, Calendar and Map while any filter is applied; not in the embed. Share the link builder with `ShareMenu`. Verify with tests: no banner unfiltered; `focus=FA4` + `city=Lisbon` scope text and copied URL `<origin>/events/all?focus=FA4&city=Lisbon`; banner gone after Clear all.
- [ ] 3.2 `events-share-banner-link-copied` with `view` and `filters_count`. Verify with an analytics test.
- [ ] 3.3 Port `CoverArt` into `EventCover` (same props, every caller unchanged): wash, three blurred blobs, one of five figures incl. the corner cube, grain; palettes `[deep, mid, light]` per focus area and the banners' brand sets; deterministic from the uid on server and client. Keep `CityHeader`'s LAB-3540 art. Verify with tests: same uid → same markup; uids that hit all five figures; Neurotech colours; no hydration warning on `/events/all` in dev.
- [ ] 3.4 Run `npm run lint`, `npx tsc --noEmit`, `npm run test`; all pass (compare any failure with `origin/develop` first).
- [ ] 3.5 Run `npx -y @fission-ai/openspec@1.14.1 validate lab-3569-all-events-next --json` (telemetry off); valid.

## 4. Integration check (after PR 3, on the feature env)

- [ ] 4.1 Deploy `lab-3569` with `/lab-goal env deploy` and check the seven LAB-3569 acceptance criteria at 1440px and 390px against the prototype (`?head=white`), signed in and signed out; record results on LAB-3576.

## Workflow follow-up

- Archive this change (`/opsx:archive`) in PR 3, so `openspec/specs/events/spec.md` changes with the code.
- After group 4: move LAB-3576 / LAB-3569 to Ready for test; drafts for Roma (QA) and Polina (design review, incl. white head and the Who hosts threshold).
