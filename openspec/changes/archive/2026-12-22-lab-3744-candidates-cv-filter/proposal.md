# Proposal

## Why

[LAB-3744](https://linear.app/protocollabs/issue/LAB-3744): viewers of the Candidates page want to narrow the list to people who uploaded a CV, or to people who did not.

## What Changes

- The rail and the mobile filter sheet get a "CV" section with "Has CV" and "No CV", built like the other sections.
- The filter uses `hasCv`, which the pool response already has. No backend change.

## Capabilities

### Modified Capabilities

- `job-board`: the candidate pool filters.

## Impact

- `services/jobs/candidate-pool.logic.ts`, `services/jobs/candidatePoolStore.ts`, and the rail and applied filters in `components/page/jobs/CandidatePool/`.
