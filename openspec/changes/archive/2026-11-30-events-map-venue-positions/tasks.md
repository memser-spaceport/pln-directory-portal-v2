# Tasks

Branch: `fix/LAB-3446-events-map-venue-positions` from `develop` (LAB-3446 has no Goal). The local checkout is behind
`origin/develop`: branch from `origin/develop`. Archive this change inside the same PR (repo rule).

## 1. Ignore 0,0 venues

- [x] 1.1 In `services/events/all-events.service.ts` `venuePoint`, return null when latitude and longitude are both exactly 0. Verify with new cases in `__tests__/services/events/all-events.service.test.ts`: 0,0 → `venuePoint` null; latitude 0 with longitude 32.58 → kept.

## 2. City pins sit on their events' venues

- [x] 2.1 In `components/page/events/all-events/map/pins.ts` `mapLayout`, take a city pin's position from the first event (in the given order) that has a `venuePoint`, and from `coords[cityKey]` only when none has; a pin created from the city point switches to a later event's venue. Update the file's header comment to the new rule. Verify in `__tests__/page/events/all-events-map.test.tsx`: the test "keeps the city's known point over a venue" becomes "puts a city on its first event's venue over its stored point (LAB-3446)"; new tests for a city whose first event has no venue but a later one has, a city with a stored point and no venues (stays on the stored point), and a "London" event with no city point and venue 0,0 (listed in `unplaced`, no pin).
- [x] 2.2 Add `'san francisco': [37.7749, -122.4194]` to `CITY_COORD_FIXES` in `services/events/city-coords.service.ts` and name it in the comment above. Verify with a `toCityCoords` case for a "San Francisco" row stored at `37.78` / `122.42`.

## 3. Checks

- [x] 3.1 Run `npx jest __tests__/page/events __tests__/services/events` and `npx eslint` on the touched files (the repo-wide `npm run lint` has ~340 pre-existing errors; `npm run test` has 2 pre-existing failing suites, jobs CV import and founder-guides). Verify the events suites pass and the touched files lint clean.
- [x] 3.2 Run `openspec validate events-map-venue-positions --json`. Verify `valid: true`.
- [x] 3.3 On the PR's Vercel preview, or on dev after merge, open `/events/all?view=map` and `/events/all?view=map&when=past`. Verify: no pin at 0,0 (Gulf of Guinea), pins on dev sit where their events are, and the only "Not on the map" row on Live & upcoming is `[Test] User with no Forum access` (no gathering, no venue). Attach a screenshot to LAB-3446.

## Workflow follow-up

- Archive the change in the same PR before merge (`openspec/specs/events/spec.md` then carries the new Map rule).
- After the prod release: open `os.pl.xyz/events/all?view=map` and check the San Francisco pin is in California and
  YC Demo Day is under "Not on the map" (until its gathering data is fixed); then move LAB-3446 and LAB-3444 on.
