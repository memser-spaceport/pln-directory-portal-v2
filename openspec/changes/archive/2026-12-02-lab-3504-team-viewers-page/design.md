## Context

- Design: Figma file `QwrsJ3MLLQWIikclq9tb8I`, frame 13404:1192 "F1 landing · Who viewed Acme" (desktop 13404:1234, mobile 13404:1354; row component 13404:1214; investor badge 13349:2100). Prototype https://pln-prototypes.vercel.app/prototypes/f1-who-viewed has the same copy and layout with mocked data; its rows link to member anchors and it shows no other states.
- API (backend builds it): `GET v1/teams/:uid/viewers`, signed in. 200 for the team's leads and directory admins, 403 for anyone else, 404 for an unknown team or when `TEAM_VIEWERS_PAGE_ENABLED` is off.

```ts
{
  team: { uid: string; name: string; logoUrl: string | null };
  windowDays: 30;
  total: number;
  roleMix: { role: 'investor' | 'founder' | 'engineer' | 'designer' | 'product' | 'operations' | 'other'; count: number }[];
  roleMixLabel: string; // '1 investor · 1 founder · 1 engineer'; '' when total is 0
  viewers: { memberUid: string; name: string; imageUrl: string | null; roleTitle: string | null; teamName: string | null;
             isInvestor: boolean; views: number; lastViewedAt: string }[]; // lastViewedAt desc
  missing: ('focusAreas' | 'events' | 'deals')[];
}
```

## How team edit works today (found in the code)

- `TeamDetails` (client) keeps `const [editView, setEditView] = useState(false)`. "Edit" and the "Add Company Stage / Industry Tags / About Section" pills call `onEditTeamClickHandler`, which fires `team-edit-by-lead` or `team-edit-by-admin` and sets `editView`. With `editView` it renders `EditTeamDetailsForm` (name, short description, date founded, team size, active, company stage, industry tags, about) inside `DetailsSection editView`.
- Who may edit: `isTeamLeaderOrAdmin(currentUser, team.id)` — `currentUser` is `useCurrentUserStore`. `StoreInitializer` fills it from the `userInfo` cookie (`isHydrated`), and `UserInfoChecker` later replaces it from the API (`isEnrichedByApi`). A lead's `leadingTeams` is in the cookie; a directory admin's `directory.admin.full` may arrive only with the API copy (`viewerPermissions.ts` explains why the cookie often has no `rbac`).
- Focus areas have their own section edit (`TeamFocusAreas`); events and deals are not edited on the team profile at all.
- The existing deep-link precedent is `/teams/{uid}/applicants?edit=criteria` (`TeamApplicantsView`): open once, then remove `edit` with `history.replaceState(null, …)` (state `null`, not Next's state; LAB-2893).
- Sign-in with return: `/members?backlink=<encoded path>#login`, built by `applicantsEarlyRedirect`; `PrivyModals` sends the browser to `getSafeBacklinkTarget(backlink)` after sign-in (same-origin paths with a query are accepted).

## Decisions

### `?edit=profile`

- `app/teams/[id]/page.tsx` reads `searchParams.edit`. If it is `profile` and the visitor is signed out, the page redirects to `/members?backlink=/teams/{uid}?edit=profile&<utm_*>#login` (only `edit` and `utm_source|medium|campaign|term|content` are kept, rebuilt from known fields as `applicantsEarlyRedirect` does). A small shared helper builds this link for both the profile and the viewers page.
- Signed in, the page passes `openEditOnLoad` to `TeamDetails`. `TeamDetails` opens the edit view once, as soon as `isTeamLeaderOrAdmin(currentUser, team.id)` is true. It stops waiting, without opening, when the store has the API copy (`isEnrichedByApi`) and the viewer still may not edit. Either way it removes `edit` from the address with `replaceState(null, …)` and keeps the `utm_*` params. Waiting for the API copy is what lets a directory admin in; a lead opens on the first render.
- Auto-open does not fire `team-edit-by-lead` / `team-edit-by-admin` (those count clicks on Edit). Arrivals from the email are visible from the `utm_*` params on the pageview.
- Not behind `NEXT_PUBLIC_SHOW_TEAM_VIEWERS`: the email always has this button.

### Viewers page: routing, access and data

- `app/teams/[id]/viewers/page.tsx`, a server component, in this order:
  1. Flag off → `notFound()`.
  2. Signed out → redirect to sign-in with return to `/teams/{uid}/viewers` plus `utm_*`.
  3. Fetch `GET v1/teams/{uid}/viewers` on the server with the visitor's `authToken`.
  4. 404 → `notFound()`. 403 → the "not allowed" state. Other failure → the error state. 200 → the page.
- An unknown team is already a 404 before this page runs: `app/teams/[id]/layout.tsx` (LAB-2922) wraps this route.
- The page does not pre-check lead or admin itself: the cookie often has no `rbac`, so only the API can answer for admins.
- Server fetch rather than a client React Query hook: it gives a real 404 status, one round trip, and no flash of an empty list. The data is shown only to a visitor the API allowed, so it is safe in the HTML. Service: `services/teams/team-viewers.service.ts`, `getTeamViewers(uid, authToken)` returning `{ kind: 'ok', data } | { kind: 'forbidden' } | { kind: 'not-found' } | { kind: 'error' }`. No query-key enum is needed (no client query).
- `loading.tsx` in the route shows a skeleton of this page (title, list header, three rows, rail card). Without it the parent's team-profile skeleton would show.
- Metadata: title "Who viewed {Team} | Protocol Labs Directory", `robots: noindex, nofollow`, no Open Graph (the page names people).

### Viewers page: layout (measured in Figma)

Desktop (frame 1440 wide): body padding 32px top, 80px bottom; content 1040px wide, centered (main column flexible, 688px in the frame; 32px gap; rail 320px). The rail starts 120px down so its card lines up with the top of the list. Mobile (375): one column, padding 20px 16px 40px, 20px gaps; order header, list, note, missing card. Two columns from `tablet-landscape` (960px) up, one column below.

- **Back link** "Back to {Team}" → `/teams/{uid}`: 14px arrow-left icon, 2px gap, Inter Medium 14/20, -0.2px, `#1b4dff` (`--action-foreground-brand-inverted-normal` fallback). 12px above the title block.
- **Title** "Who viewed {Team}": Inter SemiBold 28/36 (mobile 24/32), `#0a0c11`. **Subtitle** "{N} members viewed {Team}'s team profile in the last 30 days.": Inter Regular 15/22 (mobile 14/20), `#455468`. 6px gap.
- **List card**: white, 1px `#e2e8f0`, radius 12px, clips its rows. Header: `#f9fafb`, padding 14px 20px; "{N} viewers · last 30 days" Inter SemiBold 14/20 `#0a0c11` left, role mix Inter Regular 13/18 `#8897ae` right (mobile: stacked, 2px gap). 1px `#e2e8f0` dividers between header and rows.
- **Viewer row** (whole row is one link to `/members/{memberUid}`): padding 16px 20px, 14px gap, items centered. Avatar 40px circle: the member's photo, or initials Inter Medium 14/20 `#455468` on a tint (`#dee8ff`, `#dcf5e8`, `#feecdb`, picked from the name). Text column, 2px gaps: name Inter Medium 16/24 `#0a0c11` + Investor badge (8px gap); "{roleTitle} · {teamName}" Inter Regular 14/20 `#455468` (either part may be missing; no line when both are); "Viewed {n} times · last {when}" when `views > 1`, else "Viewed {when}", Inter Regular 13/18 `#8897ae`. 16px chevron-right `#8897ae` at the end. Hover: `#f9fafb` background (not in Figma; standard list hover).
- **Investor badge** (new, local; no existing badge matches): pill radius 100px, padding 3px 8px 3px 3px, 4px gap, background `linear-gradient(141deg, #e5edff 10.9%, #dff7f1 89.1%)`; 16px disc `linear-gradient(109deg, #427dff 10.9%, #44d5bb 89.1%)` with a 10px white trending-up icon; label "Investor" Inter Medium 12/16 `#1f3fbf`. Icons are downloaded from the Figma node into `public/icons/`.
- **Note** "Only signed-in members who opened {Team}'s team page are counted. Someone who came back counts once.": Inter Regular 13/18 `#8897ae`, 24px below the list (20px on mobile).
- **Missing card** "Missing from your team profile": white, 1px `#e2e8f0`, radius 12px, padding 20px, 16px gaps. Heading Inter SemiBold 16/24 `#0a0c11`; text "This is what viewers saw as empty on {Team}'s page." Inter Regular 14/20 `#455468` (4px gap). Items, 10px apart: 20px dashed-plus "missing" icon + Inter Medium 14/20 `#0a0c11`, labels from the API keys in this order: `focusAreas` "Focus areas", `events` "Events you're going to", `deals` "Deals for network teams". Button "Keep your team profile up to date", full width, 40px: the repo's primary fill button style (`components/common/Button` `.fill.primary`, `#1b4dff`, radius 8px, Inter Medium 14/20 white), rendered as a link to `/teams/{uid}?edit=profile`.
- Copy: apostrophes are typographic (’) as in Figma. Counts use the singular for 1 ("1 member viewed…", "1 viewer · last 30 days", "Viewed 2 times").
- `{when}`: `date-fns` `formatDistanceStrict(lastViewedAt, now, { addSuffix: true })` → "2 days ago", "12 days ago", "3 hours ago"; a future or invalid date shows "just now" / no time. (`utils/formatTimeAgo` abbreviates to "2d ago", which does not match Figma.)
- Role mix text: the API's `roleMixLabel`, shown as is (decided Dec 2: the backend formats it so the email and the page read the same). The FE does not format `roleMix`. An empty label shows nothing.
- Tokens: every colour is written as `var(--token, #fallback)` with the Figma fallback (the DS tokens do not load at runtime, so the fallback is what paints). Breakpoints through `styles/media.scss` mixins.

### Viewers page: states not in Figma (self-designed; Polina reviews)

- **Loading**: the skeleton above.
- **Empty** (`total` 0): title as usual; subtitle "No members viewed {Team}'s team profile in the last 30 days."; the list card shows only its header "0 viewers · last 30 days" and one line "When signed-in members open {Team}'s team page, they show up here." (Inter Regular 14/20 `#455468`, padding 24px 20px). Note and missing card stay.
- **Not allowed** (403): "Back to {Team}" link, title "Who viewed {Team}", text "Only {Team}'s team leads can see who viewed its team profile." No list, no rail. The team name comes from the team the layout already looked up (`getTeam`), since the 403 body has none.
- **Error** (5xx / network): title "Who viewed {Team}", text "We couldn't load this page." and a "Try again" button (secondary border style) that re-runs the server render (`router.refresh()`).
- **Nothing missing** (`missing` empty): no missing card, so no rail on desktop; the main column keeps its width. See open question 2.

### Analytics

In `analytics/teams.analytics.ts` (`useTeamAnalytics`), names in `TEAMS_ANALYTICS_EVENTS` (kebab-case `{domain}-{context}-{action}`):

| Event                                 | When                                                    | Properties                                                                                                    |
| ------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `team-viewers-page-viewed`            | once per page load, when the list (or empty list) shows | `teamUid`, `viewerCount`, `investorCount`, `missing` (array), `utm_source`, `utm_campaign` (null when absent) |
| `team-viewers-member-clicked`         | a viewer row is clicked                                 | `teamUid`, `memberUid`, `position` (1-based), `isInvestor`                                                    |
| `team-viewers-update-profile-clicked` | "Keep your team profile up to date" is clicked          | `teamUid`, `missing` (array)                                                                                  |

No viewer names in any event. The 403 and error states send no event.

### Components

- New `components/page/team-details/TeamViewers/`: `TeamViewersView` (client; analytics, layout), `ViewerRow`, `InvestorBadge`, `MissingFieldsCard`, `formatViewedLine.ts`, `TeamViewersMessage` (403/error), `TeamViewersSkeleton`.
- Reused: `components/common/Button` styles, Next `Link`, `next/image` (avatar), `styles/media.scss` mixins, `useTeamAnalytics`, `getTeam` (team name for 403/error), the sign-in link shape of `applicantsEarlyRedirect`.

## Open questions

1. **The button opens a form that cannot fix the listed fields.** Decided Dec 2: keep the main edit form (matches the ticket); focus areas, events and deals go to the lead as a follow-up. The main edit form has description, stage, tags and about, but not focus areas (own section edit), events (members' "going", not edited on the team) or deals. The brief and ticket say "opens the team profile in edit mode" and the email body mentions "company description", so this change opens the main form. Should `?edit=profile` instead open the Focus Areas edit when focus areas are missing? (Lead / Anuj.)
2. Decided Dec 2: hide. **Nothing missing**: hide the missing card (and with it the only "Keep your team profile up to date" button on the page), or keep the card with the button and a "Nothing missing" line? Default here: hide, matching the email (AC5). (Polina.)
3. ~~Role mix wording~~ Decided Dec 2: the contract gains `roleMixLabel: string` next to `roleMix`; the page renders it.
4. **States not in Figma** (empty, not allowed, error, loading): copy and layout above are ours. (Polina.)
5. **Avatar**: Figma shows initials on tints because the mock members have no photos. We show the member's photo when there is one. (Polina.)
