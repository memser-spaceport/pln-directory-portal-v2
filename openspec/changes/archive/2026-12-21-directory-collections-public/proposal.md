## Why

Members and Teams groups were limited to directory admins while the team checked them on real data. The groups are ready for every viewer. Search stays admin-only.

## What Changes

- Members and Teams pills, collection cards, "All …" headings and collection headers show to every viewer.
- The members and teams search fields stay for viewers with `directory.admin.full`.

## Capabilities

### Modified Capabilities

- `members`: groups are public; search stays admin-only.
- `teams`: groups are public; search stays admin-only.

## Impact

- `components/page/members/MemberInfiniteList`
- `components/page/teams/TeamList`
- `openspec/specs/members/spec.md`
- `openspec/specs/teams/spec.md`
