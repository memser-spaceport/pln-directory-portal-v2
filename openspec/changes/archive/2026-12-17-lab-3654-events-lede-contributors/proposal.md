## Why

The All Events header still says "Meetups and conferences across the Protocol Labs network." Polina's prototype says who runs the events and links to them: "Meetups, conferences and office hours, run by 67 teams and 130 people →", each count opening the Event contributors page (Roma's bug).

Linear: [LAB-3654](https://linear.app/protocollabs/issue/LAB-3654) (sub-issue of Goal [LAB-3655](https://linear.app/protocollabs/issue/LAB-3655)). Design: Polina's prototype `prototypes/entries/events-page-redesign` (`EventsPageRedesignPrototype.tsx` `<p className={s.lede}>`, `.ledeContributors`), commit a5a2ea9c2.

## What Changes

- The header's description becomes "Meetups, conferences and office hours, run by N teams and N people", with the prototype's forward arrow on the last link. "N teams" opens `/events/contributors?tab=teams`, "N people" opens `/events/contributors` (People is its default tab).
- The counts are the Event contributors totals that the List's tiles show (`toContributorsSummary(...).teams.total` / `.people.total`), read on the server in the page's `Promise.all` from the cached `getEventContributors()`.
- 1 reads "1 team" / "1 person". A count of 0 drops its link. With no counts (the read failed, or both are 0) the description is "Meetups, conferences and office hours." with no links.
- The same for signed-in and signed-out visitors. "My Submissions" is unchanged. The embed has no header and stays so.
- New PostHog event `events-lede-contributors-clicked` with `tab` (`teams` or `people`).
- The events spec's "The page header" requirement changes, and one requirement is added.

Out of scope: the contributors page, the List tiles, host suggestions in Submit Event.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `events`: the All Events header's description.

## Impact

- `app/events/all/page.tsx`, `components/page/events/all-events/AllEventsPage.tsx`, `AllEventsHeader.tsx`, `AllEventsPage.module.scss`.
- `services/events/contributors.ts` (`toContributorCounts`), `contributors.types.ts` (`ContributorCounts`).
- `analytics/events.analytics.ts`, `utils/constants.ts`.
- No backend change: `GET /v1/irl/contributors` (LAB-3645) already exists.
