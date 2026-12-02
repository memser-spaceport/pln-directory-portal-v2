## Why

LAB-3504 (Goal LAB-3399): the F1 activation email "Who viewed your team" tells a team lead how many members viewed their team profile in the last 30 days, but it names no one ("Who they are is on LabOS, not in this email."). The email has two links into the app:

- "See who viewed {Team}" → `/teams/{uid}/viewers`, a page that names the viewers. It exists only on LabOS.
- "Keep your team profile up to date" → `/teams/{uid}?edit=profile`, the team profile opened in edit mode.

Neither exists today. Backend: `pln-directory-portal` builds `GET v1/teams/:uid/viewers` and the email (same Goal branch).

## What Changes

- New page `/teams/{uid}/viewers` behind `NEXT_PUBLIC_SHOW_TEAM_VIEWERS` (off: the route is a 404). Signed in only; a signed-out visitor goes to sign-in and comes back. Shows the Figma "F1 landing · Who viewed Acme" layout: title, subtitle, a list of viewers with the role mix, a note on what counts, and a "Missing from your team profile" card with a "Keep your team profile up to date" button. Only the team's leads and directory admins see the list (the API decides); anyone else sees a short "only the team's leads can see this" message. Loading, empty (0 viewers) and error states.
- `?edit=profile` on a team profile opens the team's main edit form when the viewer may edit the team. A signed-out visitor goes to sign-in first and comes back to the edit form. A viewer who may not edit sees the normal profile. The param leaves the address bar once used, so a reload does not reopen the form. Not behind the viewers flag: the email shows this button even while the viewers page is off.
- Three PostHog events for the viewers page: page viewed, viewer row clicked, "Keep your team profile up to date" clicked.

## Out of scope

- The F1 email, its recipients, send rules, viewer counting and role categories (backend).
- Recording team page views (LAB-3507, `POST v1/teams/:uid/views`).
- Email open tracking; the 14-day profile-edit analysis (done later in PostHog).
- Editing focus areas, events or deals from the viewers page; `?edit=profile` opens only the main team edit form (see design, open question 1).
- Any change to the existing team edit form or its fields.
- Members' own "who viewed my profile".

## Capabilities

### Modified Capabilities

- `teams`: adds the team viewers page and the `?edit=profile` link on the team profile.

## Impact

- New: `app/teams/[id]/viewers/page.tsx`, `loading.tsx`, `page.module.scss`; `components/page/team-details/TeamViewers/` (view, row, role-mix formatting, missing card, investor badge, states); `services/teams/team-viewers.service.ts` (+ types); sign-in return-link helper in `components/page/team-details/utils/`.
- Changed: `app/teams/[id]/page.tsx` (reads `edit`, signed-out redirect), `components/page/team-details/TeamDetails/TeamDetails.tsx` (opens edit view from the link), `services/teams/constants.ts` (flag), `utils/constants.ts` + `analytics/teams.analytics.ts` (events), `.env.example` (flag).
- Specs: `openspec/specs/teams/spec.md`.
