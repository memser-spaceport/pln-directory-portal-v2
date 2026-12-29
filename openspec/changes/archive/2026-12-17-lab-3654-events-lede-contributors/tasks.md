## 1. Data

- [x] 1.1 Add `ContributorCounts` to `services/events/contributors.types.ts` and `toContributorCounts` to `services/events/contributors.ts` (the tiles' totals).
- [x] 1.2 In `app/events/all/page.tsx`, add `getEventContributors().then(toContributorCounts)` to the `Promise.all`, raced against a 1000 ms timer that gives `null`, with `.catch` logging and returning `null`; pass it as `contributors` to `AllEventsPage`, which passes it to `AllEventsHeader`.

## 2. Header

- [x] 2.1 `AllEventsHeader`: the lede "Meetups, conferences and office hours, run by {teams} and {people}" with the two links and the arrow on the last; singular nouns; a 0 count dropped; "Meetups, conferences and office hours." with no counts.
- [x] 2.2 Port `.ledeContributors` from the prototype into `AllEventsPage.module.scss`, with the hover underline behind `(hover: hover) and (pointer: fine)`.
- [x] 2.3 Add `onEventsLedeContributorsClicked({ tab })` (`events-lede-contributors-clicked`) and call it on a link press.

## 3. Tests

- [x] 3.1 `__tests__/page/events/all-events-page.test.tsx`: copy and hrefs, arrow placement, analytics, singular, one count 0, null and both 0, signed in, the embed.
- [x] 3.2 `__tests__/page/events/all-events-route.test.tsx`: counts handed down signed out and in, `null` on failure, no read with the flag off; with fake timers, `null` after 1000 ms when the read never answers, the counts when it answers at 900 ms, and no unhandled rejection from a read that fails after the timer.
- [x] 3.3 `__tests__/services/events/contributors.test.ts`: `toContributorCounts`.
