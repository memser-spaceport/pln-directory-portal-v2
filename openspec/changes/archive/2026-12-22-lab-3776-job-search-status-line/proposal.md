# Proposal

## Why

[LAB-3776](https://linear.app/protocollabs/issue/LAB-3776): the line under the job search status question promised "never to your current team". The Candidates page has no such check.

## What Changes

- A Job Aspirant reads that the status decides whether the Candidates page shows their profile.
- Everyone else reads that it decides whether they are suggested to hiring teams by email.

## Capabilities

### Modified Capabilities

- `profiles`: what the line under the job search status question says.

## Impact

- `JobSearchStatusInput` and its four hosts, `hasJobAspirantPolicy` in `candidatesVisibility.ts`. No backend change.
