## Why

LAB-3593 fixes two Job Board faults from the LAB-2427 QA. In review, Rejected, and Inactive rows showed "26y ago", because `toRole()` set a 2000-01-01 placeholder date. After Bring back, the row kept "Inactive" and the Bring back item until a page reload, though the API answered LIVE.

## What changes

- `toRole()` uses the dates that the API sends, else none. The API sends none today, so these rows show no age.
- The Mark inactive and Bring back write puts its response item into the private list cache at once, then refetches. The private list reads use `cache: 'no-store'`.
- The team profile drawer shows the status of the last write, and the team profile refreshes its server data in place.
- The optional apply link does not change. The API does not change.
