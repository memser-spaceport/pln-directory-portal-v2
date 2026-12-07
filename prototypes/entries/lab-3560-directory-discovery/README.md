# LAB-3560: Find members and teams

## Review

Use the same search on both lists. Compare these tasks with both design options:

- **Find a researcher:** Open Members, then find the scientist from Distant Echo.
- **Find launch support:** Open Teams, then find the group that helps founders with a launch.
- **Compare order:** Clear the search. Check which results appear first in Impact order and Collections.

Impact order groups mock results by team priority, portfolio membership, then other teams. Members follow their main team. This view represents people with access to priorities. The rank rules and access for other viewers remain TBD.

Collections shows one mock set at a time. Compare curated sets with the current filters before a build. The design decision remains open.

## Reuse

- Import the common Tabs component for the page switch. Mount it after the first client render.
- Reuse MemberCard and TeamGridView SCSS. Use local, read-only card markup without profile links, auth, analytics, or services.
- Keep the review switch outside the page content. Use LabOS color tokens with fallbacks.

## Design checks

Lessons 2, 3 and 29: keep one search and one set of results. Do not add a second route to the Researcher Directory. Check that the selected collection, result count and empty state agree. Check keyboard focus, 44 px controls, and text wrap at 390 px.
