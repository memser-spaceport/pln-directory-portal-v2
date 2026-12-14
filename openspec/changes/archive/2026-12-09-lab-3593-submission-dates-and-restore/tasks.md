## Tasks

- [x] Remove the 2000-01-01 placeholder dates from `toRole()` in `services/jobs/job-submissions.ts`.
- [x] Add `upsertSubmission` and write the inactive response into the `job-submissions` cache in `useJobSubmissionActions`.
- [x] Read the private list and the submission teams with `cache: 'no-store'`.
- [x] Show the written status in the team profile drawer and call `router.refresh()` there.
- [x] Sort a team's roles with no date last in `TeamOpenRoles`.
- [x] Test the dates, the upsert, and Bring back with LIVE and CLOSED answers on a board row.
