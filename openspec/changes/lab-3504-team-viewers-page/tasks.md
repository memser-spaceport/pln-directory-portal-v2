## 1. `?edit=profile` on the team profile

- [ ] 1.1 Shared sign-in return-link helper (`/members?backlink=…#login`, keeps only named fields and `utm_*`)
- [ ] 1.2 `app/teams/[id]/page.tsx`: read `edit`; signed out with `edit=profile` → sign-in redirect; pass `openEditOnLoad` to `TeamDetails`
- [ ] 1.3 `TeamDetails`: open the edit view once when `isTeamLeaderOrAdmin` is true; stop waiting on `isEnrichedByApi`; remove `edit` with `replaceState(null, …)` keeping other params
- [ ] 1.4 Tests: lead opens edit; admin opens after API copy; non-editor stays on profile; param stripped; no reopen on rerender; signed-out redirect link

## 2. Viewers page

- [ ] 2.1 `SHOW_TEAM_VIEWERS` flag in `services/teams/constants.ts`; `NEXT_PUBLIC_SHOW_TEAM_VIEWERS=` in `.env.example`
- [ ] 2.2 `services/teams/team-viewers.service.ts` + types: `getTeamViewers(uid, authToken)` → ok / forbidden / not-found / error
- [ ] 2.3 `app/teams/[id]/viewers/page.tsx`: flag, sign-in redirect, fetch, 404 → `notFound()`, metadata (noindex); `loading.tsx` skeleton
- [ ] 2.4 `components/page/team-details/TeamViewers/`: view, row (link to member), investor badge (download Figma icons), role-mix and "Viewed …" formatting, missing card + button link, empty / not-allowed / error states; SCSS modules with media mixins and token fallbacks
- [ ] 2.5 Tests: content and copy from the Figma example; singular counts; role mix; viewed line; missing card only with missing fields; empty, 403, error + Try again; row and button hrefs; service status mapping; page flag-off and signed-out branches

## 3. Analytics

- [ ] 3.1 `TEAMS_ANALYTICS_EVENTS` + `useTeamAnalytics`: `team-viewers-page-viewed`, `team-viewers-member-clicked`, `team-viewers-update-profile-clicked`
- [ ] 3.2 Tests: viewed fires once with counts and utm; row and button clicks; no event in 403 / error

## 4. Checks

- [ ] 4.1 `npm run lint` on touched files (diff against baseline), `npm run test` on touched suites, `prettier --check`, `tsc --noEmit` (diff against baseline), `sass` compile of new modules
- [ ] 4.2 Browser: 390px and desktop, against Figma 13404:1234 / 13404:1354, with a mocked API response
- [ ] 4.3 `openspec validate lab-3504-team-viewers-page --json`
- [ ] 4.4 Archive the change into `openspec/specs/teams/spec.md` in the PR that ships the code
