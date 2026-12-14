# Proposal

## Why

[LAB-3446](https://linear.app/protocollabs/issue/LAB-3446) (prod twin
[LAB-3444](https://linear.app/protocollabs/issue/LAB-3444)): the All Events map does not use the events' own
locations well. Checked on 2026-11-30 on dev (`directoryv2.dev.os.pl.xyz/events/all?view=map`) and prod
(`os.pl.xyz`), both on 8393dfc27 (LAB-3458), which already pins an event on its venue when its gathering has no
position. Prod's "Not on the map" list is now empty, and Lake Nona and Proof of Talk are pinned. Two problems are
left:

1. **A wrong gathering position beats the event's own venue.** A city pin sits on the gathering's stored point even
   when the events in it have exact venue positions. Prod's "San Francisco" gathering is stored at longitude
   `122.42` (should be `-122.42`), so its pin is in East Asia while its 29 events have San Francisco venues. On dev,
   10 gatherings sit more than 300 km from their own events' venues.
2. **0,0 is taken as a venue.** The API returns `venue` 0,0 for events the old events service had no address for.
   YC Demo Day (gathering "London", no position) is pinned as "London" in the Gulf of Guinea. 17 prod and 88 dev
   events have 0,0. The backend change of the same name in `pln-directory-portal` stops sending it; the map must
   not trust it either.

The remaining "Not on the map" row on dev (`[Test] User with no Forum access`) has no gathering and no venue, so the
list is right to show it.

## What Changes

- A venue at exactly 0,0 counts as no position.
- A city pin sits on its soonest event's venue when any of its events has one; the gathering's stored point (with the
  existing per-city fixes) is used only when none has. San Francisco is added to the per-city fixes for that case.
- Unchanged: events with no city still get a pin on their own venue; events with neither a usable city point nor a
  venue are listed under "Not on the map"; the drawer and cards are as LAB-3458 left them.

Out of scope: geocoding an address with no position; fixing gathering data (the San Francisco longitude, YC Demo Day
filed under "London"), which is the owner's data work; placing each event pin on its own venue at high zoom (pins
stay spread around the city's point, Polina 2026-11-20).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `events`: the Map view requirement says where a city pin sits and which events are "Not on the map".

## Impact

- Code: `services/events/all-events.service.ts` (`venuePoint`), `components/page/events/all-events/map/pins.ts`
  (`mapLayout`), `services/events/city-coords.service.ts` (`CITY_COORD_FIXES`). Tests in
  `__tests__/page/events/all-events-map.test.tsx` and `__tests__/services/events/all-events.service.test.ts`.
- No API, analytics or dependency change. Works with the API as it is today and after the backend change.
