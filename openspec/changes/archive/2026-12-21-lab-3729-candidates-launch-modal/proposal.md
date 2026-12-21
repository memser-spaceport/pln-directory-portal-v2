# Proposal

## Why

[LAB-3729](https://linear.app/protocollabs/issue/LAB-3729) (part of Goal [LAB-3725](https://linear.app/protocollabs/issue/LAB-3725)): when the Candidates page goes live, the launch audience gets one email and sees one modal about it. The audience is the current team leads of PL Portfolio teams, decided by the backend. This change is the frontend half of the modal.

## What Changes

- A modal, ported from the job-board prototype, announces the Candidates page on any Directory page. It shows once per member.
- The backend says who the audience is (`GET /v1/candidate-pool/announcement`). "Seen" is the member's `candidates_announcement` UI flag.
- Closing the modal in any way, Browse candidates, and opening `/jobs/candidates` count as seen.
- The modal waits until no other dialog is open.

## Out of scope

- The audience rule and the endpoint (backend).
- Who can open `/jobs/candidates`.

## Capabilities

### Modified Capabilities

- `job-board`: adds the Candidates launch modal. No existing requirement changes.

## Impact

- `components/page/jobs/CandidatesAnnouncement/`, mounted in `app/layout.tsx` through `app/ClientDynamics.tsx`.
- `services/jobs/` (service, hook, query key, link) and `schema/candidate-pool.ts`.
- `Drawer`, `MobileDrawer` and the agent panel get a `data-dialog-layer` attribute, so the modal can tell they are open.
