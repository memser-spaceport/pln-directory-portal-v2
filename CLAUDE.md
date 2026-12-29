# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Protocol Labs Directory frontend — a Next.js 16.4.6 (App Router) application for browsing and managing members, teams, projects, events, and forum content in the Protocol Labs network. Uses React 19.2.5, TypeScript, SCSS modules, and Zustand/React Query for state management. Node 22.23.4 (`.nvmrc` and the Dockerfile; `engines` `22.x`), npm (`package-lock.json`; `.npmrc` sets `legacy-peer-deps=true`).

## Commands

- **Dev server:** `npm run dev` (runs on http://localhost:4200; `predev` builds the AI Apps bridge first)
- **Build:** `npm run build` (`prebuild` builds the AI Apps bridge first)
- **Lint:** `npm run lint` (ESLint 9 CLI, `eslint . --ext .ts,.tsx`, flat config in `eslint.config.mjs`)
- **Format:** `npm run prettier:all` (single quotes, 120 char width)
- **Format check:** `npm run prettier:check`
- **Run all tests:** `npm run test` (Jest with jsdom)
- **Run single test:** `npx jest <path-to-test-file>` or `npx jest --testPathPattern <pattern>`
- **Watch tests:** `npm run test:watch`
- **Storybook:** `npm run storybook` (port 6006)

## Architecture

### App Router Structure (`app/`)

Uses Next.js App Router with route groups. The homepage is the root page (`/`, `app/page.tsx`); the old `/home` redirects to it (`utils/home-redirects.js`). Key routes:

- `/`, `/members`, `/teams`, `/projects`, `/events`, `/forum`, `/jobs` — main listing pages
- `/members/[id]`, `/teams/[id]`, `/projects/[id]` — detail pages
- `/settings`, `/notifications`, `/sign-up`, `/ai-search` (AI Search; old `/husky` URLs redirect) — utility pages
- `/demoday`, `/alignment-asset`, `/changelog` — feature pages
- `/api/` — Next.js API routes (ai-apps, contact-support, design-canvas, forum, jobs, members-search, og, plaa, revalidate, spotlight, teams)

Route groups use parenthesized folders (e.g., `members/(members-page)/@content`, `@filters`) for parallel routes and layout composition.

Next 16 request APIs are async: `await cookies()` / `await headers()`, and page/layout `params` and `searchParams` are Promises (`params: Promise<{ id: string }>`).

### Authentication Flow

- **Proxy** (`proxy.ts`, the Next 16 name for middleware): Server-side auth via cookies (`authToken`, `refreshToken`, `userInfo`). Validates tokens on every request, refreshes expired tokens, and passes auth state to Server Components on the forwarded request. It ignores client-sent `authToken`, `refreshToken`, `userInfo`, and `isLoggedIn` headers. Page responses do not include `authToken`, `refreshToken`, or `userInfo`.
- **Client-side**: `getCookiesFromHeaders()` in `utils/next-helpers.ts` reads auth state from headers in Server Components. Client components use `getCookiesFromClient()` from `utils/third-party.helper.ts`.
- **Fetch wrapper** (`utils/fetch-wrapper.ts`): `customFetch()` handles authenticated API calls with automatic token refresh and retry on 401.
- **Auth provider**: Privy (`@privy-io/react-auth`) for login.

### State Management

Two patterns coexist:

1. **Zustand stores** (`services/*/store.ts`) — lightweight client state (user profile image, filter state). Filter stores use a generic factory `createFilterStore()` from `services/filters/`.
2. **React Query** (`@tanstack/react-query`) — server state, data fetching, and cache invalidation. Hooks live in `services/*/hooks/use*.ts`. Query keys are defined as enums in `services/*/constants.ts`. The `QueryProvider` wraps the app in `providers/QueryProvider.tsx`.

### Services Layer (`services/`)

Organized by domain (members, teams, events, projects, forum, demo-day, search, notifications, etc.). Each domain typically has:

- `*.service.ts` — API call functions (server-side compatible, use `fetch` directly with `process.env.DIRECTORY_API_URL`)
- `hooks/use*.ts` — React Query hooks wrapping service functions
- `constants.ts` — query key enums
- `store.ts` — Zustand store (if needed)

Backend API base URL: `process.env.DIRECTORY_API_URL` (e.g., `/v1/members`, `/v1/teams`).

### Component Organization (`components/`)

- **`ui/`** — Reusable, stateless UI primitives (tooltips, spinners, tabs, modals, tags, dialogs)
- **`core/`** — App-wide components (navbar, login, register dialogs, toast, loader, mobile nav, office-hours rating)
- **`form/`** — Form-specific components
- **`page/`** — Page-specific components organized by feature (members, teams, projects, events, forum, demo-day, onboarding, settings, etc.)
- **`icons/`** — Icon components

### Styling

- **SCSS Modules** — components use co-located `.module.scss` files
- **Global styles** — `styles/colors.scss` (CSS custom properties), `styles/media.scss` (responsive breakpoint mixins), `styles/mixins.scss`
- **Breakpoints**: mobile (<640px), tablet-portrait (640-959px), tablet-landscape (960-1199px), desktop (1200px+)
- **Responsive mixins**: `@include mobile-only`, `@include tablet-portrait`, `@include tablet-landscape`, `@include desktop`, etc. (defined in `styles/media.scss`)

### Form Validation

Uses both **Zod** (`schema/`) and **Yup** for form validation, with **react-hook-form** (`@hookform/resolvers`) for form state management.

### Analytics

PostHog integration. Analytics event functions are in `analytics/*.analytics.ts`, organized by feature domain.

Profile suggestion events (LAB-3798) live in `analytics/profile-suggestions.analytics.ts` and send no member fields. `SuggestedRailTracker` counts only links with `data-suggestion-link`. Spec: `openspec/specs/profiles/spec.md`.

To comment current-cycle Linear issues with related PostHog events, run the `posthog-linear-events` skill (`.claude/skills/posthog-linear-events/`). Requires Linear MCP.

### Testing

- **Jest 29** with `@testing-library/react` — tests live in `__tests__/` and mirror the source structure (e.g. `core/`, `page/`, `ui/`, `services/`, `utils/`, `hooks/`); `proxy.test.ts` covers `proxy.ts`. Jest runs only `*.test.*` and `*.spec.*` files, and ignores `pl-design-system/`, `prototypes/` and `design-canvas/`. ESM-only packages (`react-calendar` and its dependencies) are transformed: add one to `ESM_PACKAGES` in `jest.config.ts` rather than mocking it.
- **CI:** `.github/workflows/tests.yml` runs Jest on PRs into `develop` in 4 shards without coverage (one shard locally: `npx jest --coverage=false --shard=1/4`); `jest-coverage.yml` runs the whole suite with coverage after a merge into `develop`. A new test file needs no CI change.
- **Storybook 9 + Vitest 3** — `vitest.config.ts` runs Storybook stories as browser tests via Playwright (Chromium)
- Global mocks for `next/navigation`, `next/image`, `next/cache`, `@tanstack/react-query`, `nuqs`, `react-quill-new`, and `quill-image-uploader` are in `jest.setup.js`
- **Which tests to write:** logic, access, forms, requests and fixed bugs; not copy, colors or spacing. Extend the existing test file instead of adding one per ticket. Full rule: `AGENTS.md`, "Which tests to write".

### LabOS agent

The "Update my profile" suggestion (LAB-3501) fills the composer on the panel and full page. Only the member submits it.

The in-app agent (LAB-3272) lives in `services/labos-agent/` and `components/core/labos-agent/`. Open it only with `openAgent({ context })` from `useOpenAgent()`. The local gate is on by default (LAB-3344), and `GET /v1/labos-agent/access` decides for each member; `localStorage['labos-agent'] = 'off'` turns it off in one browser. Chat calls C1 by default; `localStorage['labos-agent-api'] = 'mock'` uses the mock client and shows "Mock answers" in the panel. The store keeps one chat per context, so closing the panel keeps the chat. `LabosAgentRoot` mounts through `app/ClientDynamics.tsx`. Each C1 proposal shows an action card; only its Confirm calls C2 (`POST /v1/labos-agent/actions/confirm`) to save, and card state lives with the turn in the store. The guard in `decide` stops a second C2 call; HTML fields show as plain text through `htmlToPlainText` (`utils/html`); a 409 `PROPOSAL_CLOSED` shows its stored `status`. Intro drafts (S3): "Ask the agent" next to "Request an intro" opens the agent with `page: 'intro'`; each C1 draft shows a draft card whose Send calls the existing `createIntroRequest` (C3) with `{ type, targetId, text }` only, and whose events use the intro funnel events with `source: 'agent'`. S5 (LAB-3302): for members with agent access, `GlobalFeedback` shows `LabosAgentCorner` (Agent and Feedback tabs) instead of the feedback button, Ctrl/⌘ J toggles the agent, and `pageContextFromLocation` gives the page context, `toChatContext` sends `member`, `team`, `job` or `profile` with its id (contract section 9), and the chip ✕ removes the C1 `context`. Only a dialog with the `data-labos-agent-passthrough` marker (the news story) lets the agent open over it; other dialogs block it. `GlobalFeedback` waits for agent access (`'unknown'`) before it shows the corner or the feedback button. S6 (LAB-3318): `@` or the + button opens `LabosAgentMentionPicker`, which searches C4 (`searchMentions`, 300 ms wait); picked items become chips, and C1 gets them as top-level `mentions` (`type` with `uid` or `page`, at most 5). Agent events (LAB-3297): `useLabosAgentAnalytics` sends the 10 v0 `agent-*` events; the store `session` holds the `conversationId` of each dock session, `openAgent` takes `entryPoint`, and `useLabosAgentDockEvents` in `LabosAgentRoot` sends the dock open and close events. A close sends no `agent-action-cancelled`; Cancel or New chat does (V0-R6). While an intro card waits, each C1 message carries the newest one as top-level `introDraft` (`currentIntroDraft`, LAB-3362); its text never goes into an event or a log. Events hold only lengths, counts, booleans and enums. Specs: `openspec/specs/labos-agent/spec.md`, `openspec/specs/intro-requests/spec.md`, `openspec/specs/feedback/spec.md`.

Replaced intro drafts (LAB-3362, V0-R9): a newer draft for the same target in a later turn replaces older waiting cards (`replacedDraftIds` in `labos-agent.open-cards.ts`). They show "Replaced by a newer draft" with no Send or Cancel, are not in `openCards` or `currentIntroDraft`, and send no `agent-action-cancelled`.

Job board role facts (LAB-3515): the row and the detail pane build meta from `roleSeniorityLabel`, `formatPay` and `getRoleListedDate` in `utils/jobs.utils.ts`. Do not print "Unknown" or fall back to `lastUpdated` there. `getJobDate` stays for sorting, new counts and JSON-LD. Spec: `openspec/specs/job-board/spec.md`.

For Job Aspirant modal events or dismissal rules, read “The profile visibility modal shows once” in `openspec/specs/job-board/spec.md`.

For Candidates launch modal events (LAB-3798), read “Candidates launch modal counts as seen” in the same spec. They pass `includeUserFields: false` to `captureCandidatesEvent`.

Job board private rows (LAB-3593): `toRole()` in `services/jobs/job-submissions.ts` uses only the dates the API sends, never a placeholder date. After Mark inactive or Bring back, `useJobSubmissionActions` writes the response item into the `job-submissions` cache with `upsertSubmission`, then refetches. The private list reads use `cache: 'no-store'`. Spec: `openspec/specs/job-board/spec.md`.

Job board submit and In review (LAB-3603): only team, title, category and description are required; seniority and work mode go as `null` and location as `[]`. The form starts on `primaryTeamUid` from `submission-teams` (`defaultSubmissionTeamUid`). `useJobSubmissions` is the shared first page of 100 (as before); `useReviewSubmissions` sends `status=IN_REVIEW` (+ `teamUid` per team) and reads up to 50 pages, with the API `total` only when every row matched. Keys are `submissionsListKey(viewerUid, filter)` (viewer uid from the store); writes and invalidation touch only `submissionsViewerKey(viewerUid)`. Team page Open Jobs is published rows only; Rejected/Inactive/Closed go to "Other statuses". `canSeeTeamReview` (Directory Admin, or approved member by member-profile teams) gates the In review controls only; the API decides the rows, and `canSubmitRole` stays the submit rule. Params live in `services/jobs/reviewParam.ts`: `/teams/<uid>?jobs=in-review` (Telegram Asks target) and the admin board queue `/jobs?review=in-review`. `RoleReviewTabs` is the shared pill control. Spec: `openspec/specs/job-board/spec.md`.

Job board admin In review queue (LAB-3603 QA): the submissions API filters only status and team. `filterReviewQueue` applies the board search and filters to the queue rows. The header counts the shown rows. `reviewQueueRoleCategoryFacet` gives the Role Category options. Cards in the queue get `showReviewTabs={false}`, so they send no unfiltered team read.

Candidate pool CV filter event (LAB-3798): `useCvFilterTracking` sends it only on a press, never on a URL load, with `includeUserFields: false`. Spec: “Candidate pool CV filter” in `openspec/specs/job-board/spec.md`.

### Path Aliases

`@/*` maps to the project root (configured in `tsconfig.json`). Use `@/components/...`, `@/services/...`, `@/utils/...`, etc.

### Environment

Copy `.env.example` to `.env` for local setup. Key env vars: `DIRECTORY_API_URL`, `AUTH_API_URL`, `PRIVY_AUTH_ID`, `APPLICATION_BASE_URL`, `COOKIE_DOMAIN`.

## Conventions

- ESLint flat config extends `eslint-config-next/core-web-vitals` and the Storybook plugin — `@next/next/no-img-element` and `jsx-a11y/alt-text` rules are disabled; `react/no-danger` is an error, and `dompurify` / `isomorphic-dompurify` / `html-react-parser` imports are restricted to `utils/html/`
- Member- or AI-written HTML renders only through `SafeHtml` (`@/components/ui/SafeHtml`), `safeHtmlProps` (styled-jsx components) or `parseSafeHtml` (`@/utils/html`), with a named profile from `utils/html/sanitizeProfiles.ts` (`richText` by default)
- Prettier: single quotes, 120 char print width
- Client-only components for the root layout are `dynamic(..., { ssr: false })` exports in `app/ClientDynamics.tsx` (a `'use client'` module; `ssr: false` is not allowed in Server Components)
- React Query hooks follow the pattern: fetcher function + `useQuery`/`useMutation` wrapper with query keys from domain constants
- All Events (LAB-3540): focus area colours and covers come from `services/events/focus-areas.ts`; the pills write `?focus=`, show all four areas (0 too) and stick with the toolbar (LAB-3550, `--events-controls-height`); Share holds Copy link and Embed; Past with no `year` shows the 10 most recent, `year=all` every year; the drawer cover needs `DrawerCoverProvider`. Spec: `openspec/specs/events/spec.md`
- Applied filters (LAB-3820): a page describes its active filters once (`getActive*Filters` on `services/filters/activeFilters.ts`); the chips in `AppliedFiltersBar`, the badges and every Clear read it. Teams, Members and Projects use `DirectoryAppliedFilters`. Teams and Members change filters with `createFilterActions`, which writes the URL at once; Projects has no store and pushes from `useActiveProjectFilters`. Spec: `openspec/specs/design-system/spec.md`
- Copy controls use `useCopyToClipboard()` (`hooks/useCopyToClipboard.ts`) or `CopyButton` (`@/components/ui/CopyButton`), with `CopyStatus` as the live region. No hand-rolled copied timers, toasts or tooltips. Rule: `openspec/specs/design-system/spec.md` (LAB-3480)
- Tab rows use `common/Tabs` and segmented pill switches use `ui/PillSwitch`; both slide in 200ms ease-in-out. Rule: `openspec/specs/design-system/spec.md` (LAB-3481)

## Agent skills

### Issue tracker

GitHub Issues on this repo (`memser-spaceport/pln-directory-portal-v2`), via the `gh` CLI. Planned work is specced in Linear as `LAB-####`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `CONTEXT.md` and `docs/adr/` at the repo root, neither of which exists yet — the skills create them lazily. See `docs/agents/domain.md`.

## Keep this file current

When a PR changes the stack (framework or runtime versions, package manager, scripts, test or lint tooling, folder conventions), the same PR updates this file and `AGENTS.md`. Specs under `openspec/specs/` describe product behaviour; this file describes how to work in the repo.

OpenSpec: a PR that changes how a module works must update `openspec/specs/<capability>/spec.md` in the same PR. Full rule: `AGENTS.md`.
