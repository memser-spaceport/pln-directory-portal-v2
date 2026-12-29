# AGENTS.md

## Repository Scope

Treat this repository as a **Next.js frontend monolith** using the App Router.

## Tech Stack

- **Node.js:** **22.23.4** (`.nvmrc`, also the Docker `NODE_VERSION`). `package.json` `engines` is `22.x`, which Vercel uses to pick the runtime major; the Docker image builds on `node:22.23.4-alpine`. Bump `.nvmrc` and the Dockerfile together.
- **Package manager:** npm (`package-lock.json`). `.npmrc` sets `legacy-peer-deps=true`.
- **Next.js:** `16.4.6` (App Router)
- **React / React DOM:** `19.2.5`
- **TypeScript:** `^5` with `strict: true`
- **Styling:** Sass (`sass`), CSS/SCSS modules, global SCSS in `app/globals.scss` and `styles/index.scss`
- **Data fetching/cache:** native `fetch`, Next cache controls (`cache`, `next.tags`), TanStack Query (`@tanstack/react-query` v5)
- **State:** Zustand (`^5`); URL query state with `nuqs`
- **Validation/Form:** Zod, Yup, React Hook Form
- **Testing:** Jest 29 (`npm test`, jsdom; ESM-only packages such as `react-calendar` are transformed via `ESM_PACKAGES` in `jest.config.ts`); Storybook 9 stories run as Vitest 3 browser tests (Playwright, Chromium) via `vitest.config.ts`
- **Lint/Format:** ESLint 9 flat config in `eslint.config.mjs` (`eslint-config-next/core-web-vitals`, Storybook plugin; ignores `pl-design-system/`), Prettier (`singleQuote: true`, `printWidth: 120`)

## Directory Map

- `app/`
  - Next App Router routes (`page.tsx`, `layout.tsx`, `loading.tsx`)
  - Route handlers under `app/api/**/route.ts`
  - Route groups and parallel routes (example: `app/members/(members-page)/@filters`, `@content`)
  - Dynamic segments (examples: `[id]`, `[demoDayId]`, `[slug]`)
- `components/`
  - `components/page/`: feature/page-specific UI
  - `components/core/`: cross-page app shell and shared flows
  - `components/ui/`: reusable presentational primitives
  - `components/common/`: shared building blocks (`Badge`, `Button`, `Modal`, `Tabs`, ...)
  - `components/form/`: form-specific building blocks
  - Use `common/TextSwap` to keep the width of controls whose labels change (LAB-3481).
  - Tab rows use `common/Tabs`; segmented pill switches use `ui/PillSwitch`. `PillSwitch` uses `TAB_INDICATOR_SLIDE` (`common/Tabs/indicatorMotion.ts`), which matches the CSS timing of `Tabs.module.scss` (LAB-3481).
  - `components/icons/`: icon components
  - Use `common/ArrowMorph` (a static chevron, no animation) on links that leave the page, not on buttons that open content on the same page (LAB-3481).
- `services/`
  - Primary business/data access layer (`*.service.ts`)
  - Domain folders with hooks/types/store where needed
- `hooks/`: shared React hooks (`use...`)
- `utils/`: cross-cutting helpers (`fetch-wrapper`, auth helpers, common utilities)
- `providers/`: app-level providers (`QueryProvider`, `StoreInitializer`, analytics, push notifications)
- `constants/`: route constants and shared fixed values
- `types/`: shared TypeScript domain models
- `analytics/`: tracking/event helpers
- `schema/`: Zod form schemas
- `styles/`: global SCSS (`colors.scss`, `media.scss`, `mixins.scss`)
- `__tests__/`: Jest tests; Jest runs only `*.test.*` and `*.spec.*` files (`testMatch` in `jest.config.ts`)
- `stories/`: Storybook stories
- `public/`: static assets
- `prototypes/`: isolated AI UI previews (mocked data only); see [prototypes/README.md](prototypes/README.md)
- `app/prototypes/`: routes for `/prototypes` index and `/prototypes/[key]` detail pages
- `proxy.ts`: auth and route protection (Next 16 name for the former `middleware.ts`)
- `ai-apps-bridge/`: AI Apps bridge source; `scripts/build-ai-apps-bridge.mjs` builds it before `dev` and `build`
- `design-canvas/`: dev-only design canvas tooling; see [design-canvas/README.md](design-canvas/README.md)
- `pl-design-system/`: separate Next 14 / React 18 design-system app with its own `package.json` and `CLAUDE.md`; excluded from this app's `tsconfig.json`, ESLint and Jest

## Next.js App Router Setup

- Keep global providers in `app/layout.tsx`.
- Use route-group layouts for list pages that need parallel routes (`filters`, `content`).
- Keep BFF/proxy logic in `app/api/**/route.ts`; keep upstream service calls in `services/`.
- Use `next/headers` on server boundaries; `cookies()` and `headers()` are async (`await cookies()`); avoid client-only APIs in server route handlers.
- Page and layout `params` and `searchParams` are Promises: type them as `params: Promise<{ id: string }>` and `await` them.

## Build, Lint, Test, and Run

- Install dependencies: `npm install`
- Start dev server: `npm run dev` (runs on `http://localhost:4200`; `predev` builds the AI Apps bridge first)
- Build production bundle: `npm run build` (`prebuild` builds the AI Apps bridge first)
- Start production server: `npm run start` (port 4200)
- Run lint: `npm run lint` (`eslint . --ext .ts,.tsx`)
- Check formatting: `npm run prettier:check` (fix with `npm run prettier:all`)
- Run tests: `npm run test`
- Run tests in watch mode: `npm run test:watch`
- Run one CI shard: `npx jest --coverage=false --shard=1/4` (PRs into `develop` run 4 shards without coverage, `.github/workflows/tests.yml`; coverage runs after the merge)
- Run Storybook: `npm run storybook` (port 6006)

## Agent Rules

1. Keep route UI files inside `app/` and preserve App Router conventions (`page.tsx`, `layout.tsx`, `loading.tsx`, `route.ts`).
2. Keep business logic and upstream API calls in `services/`; keep rendering logic in `components/`.
3. Avoid deep relative import chains.
4. Avoid `any` by default; allow it only for documented edge cases where a safe type is impractical or would break required behavior.
5. Define and reuse domain types in `types/*.types.ts` before adding new service or component logic.
6. Keep route handlers in `app/api/**/route.ts` thin; delegate fetching and transformation to `services/`.
7. Standardize API errors to a consistent typed shape (`status`, `statusText` or `message`, optional payload).
8. Validate external inputs (query, body, cookies) at boundaries.
9. Name hooks with `use...` and keep side effects inside `useEffect` or dedicated service utilities.
10. Follow established naming patterns: `*.service.ts`, `*.types.ts`, `*.analytics.ts`, `*.module.scss`.
11. Keep shared UI primitives in `components/ui`, cross-feature shells in `components/core`, and feature UI in `components/page`.
12. Co-locate styles with components using CSS/SCSS modules; avoid new global styles unless they are truly cross-cutting.
13. Reuse existing auth and token utilities (`proxy.ts`, fetch wrapper, auth services) instead of duplicating auth flows.
14. Require tests for new service logic and critical UI behavior; run `npm run lint` and `npm run test` before merge. What to test and what not: [Which tests to write](#which-tests-to-write).
15. One component per file. Never define multiple components in a single file. Co-locate SCSS modules with components: `ComponentName.tsx` + `ComponentName.module.scss` in the same directory. Never import styles from unrelated feature directories.
16. Follow the established service layer structure under `services/`: service functions in `services/{domain}/{domain}.service.ts`, TanStack Query hooks in `services/{domain}/hooks/use...ts`, and query keys as a typed enum in `services/{domain}/constants.ts` (e.g., `DealsQueryKeys`). Never use inline string query keys.
17. Always use `customFetch()` from `@/utils/fetch-wrapper` for authenticated API requests. Never use raw `fetch()` with `credentials: 'include'` directly — this bypasses automatic token refresh handling.
18. Before creating a new component, check for existing components that can be extended or adapted. Extract generic behavior into reusable components in `components/core/` or `components/ui/`. Never duplicate components with minor variations.
19. When adding navigation items, update both desktop (`navbar/`) and mobile (`MobileBottomNav/`) navigation. Include proper icons and selected states for mobile nav items.
20. Render member- or AI-written HTML only through `SafeHtml` (`@/components/ui/SafeHtml`), `safeHtmlProps` (styled-jsx components) or `parseSafeHtml` (`@/utils/html`). For content with its own rules, add a profile to `utils/html/sanitizeProfiles.ts` instead of a local DOMPurify config. Lint fails on `dangerouslySetInnerHTML` and on direct `dompurify` / `isomorphic-dompurify` / `html-react-parser` imports outside `utils/html/`.

## Which tests to write

The suite grew from 237 files in September 2026 to 1,094 in December. Every test is read in review and changed with the UI, so write the ones that can catch a real bug.

- **Write a test for:** logic and data transforms, access and permissions, forms and validation, requests and their errors, and every fixed bug (a test that fails without the fix).
- **Do not write a test for** a change of copy, a label, a color or spacing. Exceptions: it broke before, or the text is a consent, a legal notice or a privacy promise.
- **Extend the test file that covers the component or service.** Add a new file only for a new component or service, not for each ticket.
- **When a change breaks an old test that checks only copy or styles,** remove that check rather than update it, with the same exceptions. Do not clean up tests of code the PR does not touch.

## AI prototypes

Interactive mocked UIs live at `/prototypes` when enabled (`PROTOTYPES_ENABLED`; on in development by default, off in production). All prototype code stays under `prototypes/`; do not change production `components/`, `services/`, or feature routes to build one.

To add a prototype: create `prototypes/entries/<key>/` (component + `mocks.ts`), register it in `prototypes/registry.ts`, verify `/prototypes` and `/prototypes/<key>`. Full workflow and rules: [prototypes/README.md](prototypes/README.md).

## News images

Use the shared `NewsImage` for Home, News and story detail. Check image results at hydration and on load or error. See [the Home spec](openspec/specs/home/spec.md).

## LabOS agent (LAB-3272)

- The "Update my profile" suggestion (LAB-3501) fills the composer on the panel and full page. Only the member submits it.
- Open the agent only through `openAgent({ context })` from `useOpenAgent()` (`services/labos-agent/store.ts`). `LabosAgentRoot` mounts the one panel, client-only, through `app/ClientDynamics.tsx`.
- The store keeps one chat per context (`chatKey`), so closing the panel keeps the chat. Do not keep turns in component state.
- The panel chat stays for 30 minutes since the last activity (LAB-3749). `openAgent` checks it when a closed panel opens (`labos-agent.panel-window.ts`); call `touchPanelChat` for new kinds of activity. State that only this tab has must be in `holdsPanelChat` or `panelDraft`, or it is lost after 30 minutes.
- `AskAgentButton` and the panel show only when `useLabosAgentAccess()` is true: the local gate, a signed-in member and `GET /v1/labos-agent/access`.
- The local gate is on by default (`LABOS_AGENT_ENABLED_BY_DEFAULT` in `services/labos-agent/constants.ts`, LAB-3344). `GET /v1/labos-agent/access` decides for each member. To hide the agent in one browser, set `localStorage['labos-agent'] = 'off'`. Tests that need the gate off set `'off'`.
- Chat goes through `getLabosAgentClient()`. It calls C1 by default. Set `localStorage['labos-agent-api'] = 'mock'` to use the mock (`labos-agent.mock.ts`); the panel then shows "Mock answers". No env vars.
- Action cards (S2): each C1 proposal shows a `LabosAgentActionCard`. Only Confirm calls C2 (`confirmAction`) to save; never save from the chat. Card state lives in `turn.cards` in the store. Mock words: "edit profile", "edit team", "forbidden" (403), "save fails" (Retry). A second C2 call on one mock proposal gets a 409 with the stored `status`.
- Keep the guard in `decide` (`useLabosAgentChat.ts`). It reads the store, so two calls in one tick send one C2 request. `labos-agent.decide.test.ts` fails without it.
- Show HTML fields (`bio`, `longDescription`, experience `description`) as text with `htmlToPlainText` from `utils/html`. Never render a card value as HTML.
- Intro drafts (S3, LAB-3300): "Ask the agent" sits in `RequestIntroEntry` and shows only when `useIntroRequestEligibility().canRequest` and `useLabosAgentAccess()` are true. It opens the agent with `{ page: 'intro', introTarget }` and a `prefill` message. Each C1 draft shows a `LabosAgentDraftCard`. Only its Send calls C3 (`createIntroRequest`) with exactly `{ type, targetId, text }`; never send from the chat. Keep the store guard in `sendDraft`. Error texts live in `labos-agent.drafts.ts`. Card events use the LAB-3296 intro events with `source: 'agent'`; the dialog keeps `source: 'modal'`. Mock: intro context gives a draft, "not eligible" refuses, a target uid that starts with `missing` gives a 404.
- Corner and Ctrl/⌘ J (S5, LAB-3302): for a member with agent access, `GlobalFeedback` draws `LabosAgentCorner` (Agent and Feedback tabs) in the place of `FeedbackFabButton`. Do not add a second floating button. The page context comes from `pageContextFromLocation` (`labos-agent.page-context.ts`); add a page there and in its test table. `toChatContext` sends `member`, `team`, `job` and `profile` with their ids only (contract section 9); a C1 404 `MEMBER_NOT_FOUND`, `TEAM_NOT_FOUND` or `JOB_NOT_FOUND` shows `PAGE_NOT_FOUND_TEXT`. The chip ✕ sets `readsPage` to false, and C1 then gets no `context`. Ctrl/⌘ J listens only for members with agent access (`useLabosAgentShortcut`); keep the text-field and dialog checks. A dialog blocks the agent unless it has the `data-labos-agent-passthrough` marker (`labos-agent.dialogs.ts`); only `NewsDetailModal` has it. Do not add the marker to a dialog that is not a page to read. `GlobalFeedback` shows nothing while `useLabosAgentAccessState()` is `'unknown'`. After a page 404, the chat gets `pageUnreadable` and the text comes back once only (`textRestored`).
- @mentions (S6, LAB-3318): `@` in the input or the + button opens `LabosAgentMentionPicker`. Search goes through `searchMentions` (C4) in `useLabosAgentMentionSearch`; keep the 300 ms wait and the current-query check. Group order, page items and `@` text rules live in `labos-agent.mentions.ts`. `toChatMentions` sends `{ type, uid }` or `{ type, page }` only, at most 5, as top-level `mentions` next to `context`; never send `label`. The backend decides which groups come back; do not hide groups in the panel by role. The placeholder uses `useIntroRequestEligibility()`, so panel tests mock that hook (the real hook calls `customFetch`). Mock words: "unavailable" gives a C4 503; a mention uid that starts with `missing` gives a C1 404 with `mentionIndex`. The no-context line is fixed panel text above the first answer, not part of `content`. Set the composer text from code only with `setComposerText` (an `input` event), so the `ChatInput` hint state stays correct.
- Agent events (LAB-3297) go through `useLabosAgentAnalytics` in `analytics/labos-agent.analytics.ts`, with names in `LABOS_AGENT_ANALYTICS_EVENTS`. Pass `entryPoint` to `openAgent`; `LabosAgentRoot` sends the dock events. `agent-action-cancelled` fires once per card, on Cancel or when New chat discards a card that waits (`openCards`), never on a panel close (V0-R6). A newer draft for the same target in a later turn replaces older waiting cards (`replacedDraftIds`, LAB-3362): they show "Replaced by a newer draft", do not wait and send no cancel (V0-R9). While an intro card waits, `run` in `useLabosAgentChat` sends the newest one as top-level C1 `introDraft` (`currentIntroDraft` in `labos-agent.open-cards.ts`, LAB-3362); keep it out of events and logs. Never add message text, draft text, names, emails or IDs of members, teams or news to an event.
- Behaviour spec: `openspec/specs/labos-agent/spec.md`.

## Job board

- For Job Aspirant modal events or dismissal rules, read “The profile visibility modal shows once” in `openspec/specs/job-board/spec.md`.
- For Candidates launch modal events (LAB-3798), read “Candidates launch modal counts as seen” in `openspec/specs/job-board/spec.md`.

- Job board role facts (LAB-3515): the row and the detail pane build meta from `roleSeniorityLabel`, `formatPay` and `getRoleListedDate` in `utils/jobs.utils.ts`. Do not print "Unknown" or fall back to `lastUpdated` there. `getJobDate` stays for sorting, new counts and JSON-LD. Spec: `openspec/specs/job-board/spec.md`.
- Job board private rows (LAB-3593): `toRole()` in `services/jobs/job-submissions.ts` uses only the dates the API sends, never a placeholder date. After Mark inactive or Bring back, `useJobSubmissionActions` writes the response item into the `job-submissions` cache with `upsertSubmission`, then refetches. The private list reads use `cache: 'no-store'`. Spec: `openspec/specs/job-board/spec.md`.
- Job board submit and In review (LAB-3603): only team, title, category and description are required; seniority and work mode go as `null` and location as `[]`. The form starts on `primaryTeamUid` from `submission-teams` (`defaultSubmissionTeamUid`). `useJobSubmissions` is the shared first page of 100 (as before); `useReviewSubmissions` sends `status=IN_REVIEW` (+ `teamUid` per team) and reads up to 50 pages, with the API `total` only when every row matched. Keys are `submissionsListKey(viewerUid, filter)` (viewer uid from the store); writes and invalidation touch only `submissionsViewerKey(viewerUid)`. Team page Open Jobs is published rows only; Rejected/Inactive/Closed go to "Other statuses". `canSeeTeamReview` (Directory Admin, or approved member by member-profile teams) gates the In review controls only; the API decides the rows, and `canSubmitRole` stays the submit rule. Params live in `services/jobs/reviewParam.ts`: `/teams/<uid>?jobs=in-review` (Telegram Asks target) and the admin board queue `/jobs?review=in-review`. `RoleReviewTabs` is the shared pill control. Spec: `openspec/specs/job-board/spec.md`.
- Job board admin In review queue (LAB-3603 QA): the submissions API filters only status and team. `filterReviewQueue` applies the board search and filters to the queue rows. The header counts the shown rows. `reviewQueueRoleCategoryFacet` gives the Role Category options. Cards in the queue get `showReviewTabs={false}`, so they send no unfiltered team read.
- Candidate pool CV filter event (LAB-3798): `useCvFilterTracking` sends it only on a press, never on a URL load. Spec: “Candidate pool CV filter” in `openspec/specs/job-board/spec.md`.

## All Events page (LAB-3540)

- Focus area codes, names, colours and covers live in `services/events/focus-areas.ts`. Use `focusAreaColor` or `useFocusColor`; do not add colours in components.
- The page wraps its views in `FocusPreferProvider` with the codes in `?focus=`. A filtered area comes first in tags and sets the colour of a multi-area event.
- The focus area pills (`components/page/events/focus-areas/FocusPills`) are the Focus area filter. They write `?focus=`. From 1024px they sit in the one filter row (`all-events/FilterRow`, `bar`) with the location picker and More filters, and picks show as chips too; below it the two pill rows show and the chips leave focus and city out (LAB-3750). Their choices and the rail's Focus area come from `focusEvents`: past events on a past Calendar month (`calPast`).
- The pills always show all four areas, with 0 for an area with no events (LAB-3550). Do not hide a pill by its count.
- The toolbar and the pills stick together in `.controls` from 640px. On phones `.controls` is `display: contents`, and `.pinned` sticks the pills with the Filters bar. Sticky offsets use `--events-controls-height`, which the page measures. Do not add a fixed toolbar height.
- Use `EventCover` (or `EventImage` with `cover`) for an event with no photo. Seed it with the event uid, so the art is stable.
- The drawer shows the cover only inside `DrawerCoverProvider` (`EventDrawer/DrawerCover.tsx`). Only All Events turns it on. Other pages keep no thumbnail.
- Share (`all-events/ShareMenu`) opens Copy link and the Embed dialog. Copy link uses the Embed link's query on `/events/all`, plus `month` in Calendar and `going=true`.
- Past with no `year` is "Most recent" (10 events). `year=all` is every year. Read it with `readPastYear`. "Most recent" sends no `events-year-changed` value.
- Near you: "Add location" links to `/members/<uid>`. "Change" opens the location dialog.
- Spec: `openspec/specs/events/spec.md`.

## Copy controls (LAB-3480)

- Copy through `useCopyToClipboard()` (`hooks/useCopyToClipboard.ts`) or `CopyButton`. Do not add a new copied timer, toast or tooltip. Labels come from `copyStateLabel`: "Copied" or "<Thing> copied", never "!", and "Copy failed". Send a copy event only when `copy()` resolves `copied`.
- Put `CopyStatus` next to a control that is not a `CopyButton`; tests find it by `[data-copy-status]`. Spec: `openspec/specs/design-system/spec.md`.
- A copy item in a menu keeps the menu open (`closeOnClick={false}` on a Base UI `Menu.Item`) and uses the menu's `itemCopied` class for the green tick.

## Analytics/Event Tracking Conventions

- **Event names:** kebab-case in format `{domain}-{action}` or `{domain}-{context}-{action}` (e.g., `job-clicked`, `jobs-page-viewed`, `jobs-filters-applied`)
- **Constants:** `ON_{DOMAIN}_{ACTION}` in `utils/constants.ts` (e.g., `ON_JOBS_PAGE_VIEWED: 'jobs-page-viewed'`)
- **Analytics hooks:** Create in `analytics/{domain}.analytics.ts`, prefix handlers with `on` (e.g., `onJobClicked`), include user properties (`is_authenticated`, `loggedInUserUid`, etc.)
- **Linear comments:** skill `posthog-linear-events` documents current-cycle tickets (past In Progress) with events from call sites. Requires Linear MCP. Dry-run supported.
- **Profile suggestion events (LAB-3798):** `SuggestedRailTracker` watches the server-rendered card and counts only links with `data-suggestion-link`. Spec: “Suggestion card events” in `openspec/specs/profiles/spec.md`.

## Keep This File Current

When a PR changes the stack (framework or runtime versions, package manager, scripts, test or lint tooling, folder conventions), the same PR updates this file and `CLAUDE.md`. Specs under `openspec/specs/` describe product behaviour; this file describes how to work in the repo.

## OpenSpec

A PR that changes how a module works must update that module's spec at `openspec/specs/<capability>/spec.md` in the same PR.
If that spec does not exist yet, the PR creates it.
This applies to agent PRs and to human PRs.
A PR that does not change module behaviour (refactor, styles, tests, or docs) does not need a spec change.
Archive the matching change under `openspec/changes/` in that same PR, so `openspec/specs/` updates when the code merges.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
