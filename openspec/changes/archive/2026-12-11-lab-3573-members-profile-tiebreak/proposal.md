## Why

The Members Default order used name A–Z after main-team priority. The API now uses profile fill as the second key. The page spec must say that.

## What Changes

- The Default order description follows the API: main-team priority, then profile fill (higher first), then uid.

## Capabilities

### Modified Capabilities

- `members`: the Default order tie-break.

## Impact

- `openspec/specs/members/spec.md`.
- `services/members/constants.ts` comment only. The page still sends `sort=priority:asc`.
