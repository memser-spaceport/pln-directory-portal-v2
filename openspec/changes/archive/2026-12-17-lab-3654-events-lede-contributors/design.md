## Context

- The header (`AllEventsHeader`) renders a fixed description. The List's "Event contributors" tiles (LAB-3646) read the counts in the browser through `/api/events/contributors` (`useContributorsSummary`), after the page has loaded, and only in List view.
- `getEventContributors()` (`services/events/contributors.service.ts`) wraps `GET /v1/irl/contributors` in `unstable_cache` for 300 s, tagged `ALL_EVENTS_CACHE_TAG`. `/events/contributors` and `/api/events/contributors` share the same entry.
- The embed (`/events/embed`) returns early in `AllEventsPage` with the view alone and never renders the header.

## Decisions

### D1: Read the counts on the server, beside the events

The page adds `getEventContributors().then(toContributorCounts).catch(() => null)` to its existing `Promise.all`. The sentence is in the first HTML, so it never changes after load (no text swap, no line-count change at 390px).

Trade-off, measured from a laptop on 2026-12-17 against dev (`curl -w`, 6 runs):

- `GET /v1/irl/contributors`: 1.37–1.77 s total, TTFB 1.17–1.45 s, 97 KB (134 people, 71 teams).
- `GET /v1/irl/events` (the page's own list, one page on dev): 0.75–0.89 s.

So on a cold cache the server read adds about 0.5–1 s to `/events/all`'s response. It is cold only once per deploy or server instance: `unstable_cache` serves the stale copy while it refreshes, and the List tiles' `/api/events/contributors` call warms the same entry. Chosen by the Goal lead over the alternative below.

The page waits at most 1000 ms for the counts (review fix, LAB-3655 review FE finding 1). D1 accepted the cold-cache cost, not a hang: undici waits up to 300 s for a hung API, and `unstable_cache` never caches a failure, so every request on a cold entry would pay the full time to fail. `readLedeCounts()` races the read against a 1000 ms timer that resolves `null`, and keeps the `.catch` to `null`. Past the timer the page renders "Meetups, conferences and office hours." with no links. The cached read is not cancelled: it keeps running and still fills the `unstable_cache` entry, so the next request gets the counts at once. 1000 ms is below the measured cold read (1.37–1.77 s on dev), so on a cold entry (after a deploy, or on a new instance) the first requests render the sentence without counts until the background read fills the entry, about 0.4–0.8 s later; warm requests answer from the cache at once.

Alternative: the client hook `useContributorsSummary`. No server cost, and on List view no extra request (the tiles already ask). But the lede would render the fallback sentence first and swap to the counts after load: a visible text change, and possibly a line-count change on phones.

### D2: The same numbers as the tiles

`toContributorCounts(body)` takes `toContributorsSummary(body).teams.total` and `.people.total`, so the lede and the tiles never disagree. Plain integers, as the tiles and the contributors page print them.

### D3: Fallbacks

- The read fails: `.catch` logs it and passes `null`. The page renders as before, with "Meetups, conferences and office hours." and no links.
- Both counts are 0: the same sentence.
- One count is 0: its link is dropped ("run by 12 people →"). The arrow is always on the last link shown.

### D4: Styles

The prototype's `.ledeContributors`: the lede's own type at weight 500 in brand ink, `white-space: nowrap` so a count stays with its noun and the arrow with the last link, and a focus-visible ring. The hover underline is only for `(hover: hover) and (pointer: fine)`, so a tap leaves no underline on touch screens.
