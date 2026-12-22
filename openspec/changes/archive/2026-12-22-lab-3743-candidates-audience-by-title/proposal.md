# Proposal

## Why

[LAB-3743](https://linear.app/protocollabs/issue/LAB-3743) (part of Goal [LAB-3725](https://linear.app/protocollabs/issue/LAB-3725)): the Candidates page and its launch announcement now also go to members with a founder or recruiting title on a live PL Portfolio team, not only to team leads. A Job Aspirant, and a lead whose only PL Portfolio team is deleted, can no longer open the page; a Directory Admin always can.

## What Changes

- The job-board spec states the new audience. The backend decides it (memser-spaceport/pln-directory-portal#3991).
- No change in app behaviour: the nav, the page and the launch modal already follow the backend's answer. The response keeps the field name `leadTeams`.

## Capabilities

### Modified Capabilities

- `job-board`: who opens the candidate pool, and who sees the launch modal.

## Impact

- `openspec/specs/job-board/spec.md` and a comment in `schema/candidate-pool.ts`.
