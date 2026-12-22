# Proposal

## Why

[LAB-3776](https://linear.app/protocollabs/issue/LAB-3776): the Candidates page shows a Job Aspirant's job search status and CV to founders and hiring leads, but their own profile and the job board still said that nobody else sees them.

## What Changes

- For a Job Aspirant whom the Candidates page lists, the two badges read "Shown on Candidates", with true explanations.
- The job board's profile step, its sign-up and the CV upload line follow the same rule.
- Every other member's badges and texts stay as they are.

## Capabilities

### Modified Capabilities

- `profiles`: who can see the job search status and the CV.

## Impact

- `components/page/member-details/constants/sectionVisibility.ts`, `isListedOnCandidates` in `services/jobs/job-board-viewer.ts`, and the places that show these texts. No backend change.
