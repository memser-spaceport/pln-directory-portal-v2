# Design

## Context

See proposal.md (Why). On `develop` (8393dfc27):

- `toAllEventsItem` sets `venuePoint` from `venue.latitude/longitude` when both are finite and in range, so 0,0 is
  accepted.
- `mapLayout` (`map/pins.ts`) keys a city pin by `cityKey` and sets its position once, from the first event of the
  city: `coords[cityKey]` (gathering point from `GET /v1/irl/locations`, with `CITY_COORD_FIXES` applied in
  `toCityCoords`), else that event's `venuePoint`. Later events in the city never change it. Events with no city are
  keyed by their rounded venue point.
- Items arrive sorted (soonest first; on Past newest first), so "the first event" is already the view's order.

Data seen on 2026-11-30: on prod only San Francisco's stored point is far (9,300 km) from its events' venues; on dev,
10 cities are more than 300 km off. Gathering points are entered by hand and have no checks; venue points come from a
resolved Google place (LabOS form) or the old events service.

## Goals / Non-Goals

**Goals:** a city pin lands where its events are; 0,0 is never a pin.

**Non-Goals:** per-event pins on their own venues at high zoom (kept spread around the city point by design);
detecting or reporting bad gathering data.

## Decisions

1. **Venue first, gathering point as fallback.** The city pin's position is the venue of its first event that has
   one; `coords[cityKey]` only when no event of the city has a venue. Because the first event may lack a venue while
   a later one has it, `mapLayout` sets the position when the pin is created and fills it in from a later event's
   venue if it was taken from the fallback. A city with neither stays out of `pins` and its events go to
   `unplaced`, as today.
   - Alternative: keep the gathering point and switch to the venue only when the two are more than ~300 km apart.
     Rejected: one more constant and branch to protect against data that is wrong anyway; a venue in the city is a
     fine point for a city pin at the zoom levels where city pins show (below 9).
   - Alternative: the median of all venues. Rejected: no visible gain for one city, more code.
2. **0,0 is rejected in `venuePoint`** (both numbers exactly 0), in the one place that reads the API, so every view
   that uses `venuePoint` agrees. A real latitude 0 or longitude 0 alone is kept. `toCityCoords` drops a city stored at 0,0 the same way (dev's "chicago" gathering is stored at `0.00`, `0.00`; found in the preview check).
3. **Add `'san francisco': [37.7749, -122.4194]` to `CITY_COORD_FIXES`.** With decision 1 it only matters for a San
   Francisco event with no venue, but it is the documented place for known wrong city points and costs one line.

## Risks / Trade-offs

- [A city's first event has a wrong venue, so the whole city pin moves] → venue points come from resolved places;
  far less likely than a wrong hand-typed gathering point. At zoom ≥ 9 event pins spread around the same point.
- [A gathering that groups a country ("USA", "South India" on dev) pins at its first event] → already the case for
  such gatherings without a position; the label still reads the gathering name.

## Migration Plan

Frontend only, ships with the next v2 deploy; no flag. Independent of the backend change (the backend stops sending
0,0; this change ignores it either way). Rollback: revert.
