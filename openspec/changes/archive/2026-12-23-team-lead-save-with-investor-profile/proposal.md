## Why

A team lead cannot save the team profile when the team has an investor profile. The shared team save sends the stored `investorProfile` with the rest of the team. The API treats that as an investor-profile write and refuses the whole save.

## What Changes

- Team profile forms that use the shared team save no longer send `investorProfile`.
- Fund details still save the investor profile through the team investor-profile update.

## Capabilities

### Modified Capabilities

- `teams`: team profile saves omit the investor profile.

## Impact

- `components/page/team-details/hooks/useOnSubmit.ts`
- `components/page/team-details/TeamDetails/components/EditTeamDetailsForm/EditTeamDetailsForm.tsx`
- `openspec/specs/teams/spec.md`
