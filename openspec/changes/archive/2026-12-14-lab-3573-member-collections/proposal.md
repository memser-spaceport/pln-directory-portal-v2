## Why

The member group tiles used autocomplete role lists. Those lists matched ended roles and titles such as Marketing Research, and there was no Protocol Labs staff group. The tiles now send `collection`, and the API owns the rules.

## What Changes

- Pills and cards: All, Founders, Investors, Researchers, PL Staff, New this month.
- Each group pill sets `collection`. New this month stays `isRecent=true`.
- A group with count 0 is hidden. New this month still hides under 10.
- Subtitles: founders, researchers, and PL Staff use the new copy. Investors stays the same.

## Capabilities

### Modified Capabilities

- `members`: the pills, cards, and collection header.

## Impact

- `components/page/members/MembersQuickFilters`.
- `openspec/specs/members/spec.md`.
