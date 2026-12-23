# labos-agent Specification

## Purpose

The LabOS agent (LAB-3272) is an in-app chat for signed-in members. It reads the page it was opened on and answers with LabOS news and web search. Slice S1 (LAB-3298) adds the panel, the one "open with context" call and "Ask a follow-up" on a news story. S1 has no writes. Slice S2 (LAB-3299) adds action cards: the agent proposes an edit, and only the member's Confirm saves it. Slice S3 (LAB-3300) adds intro drafts: the agent writes an intro request, and only the member's Send sends it, through the existing intro API (C3). Slice S5 (LAB-3302) adds the corner (Agent and Feedback tabs), Ctrl/⌘ J and a context chip that the member can remove. The API is contracts C1 (`POST /v1/labos-agent/chat`) and C2 (`POST /v1/labos-agent/actions/confirm`) in `contracts/lab-3272-labos-agent-api.md` (LabOS Team project files).

## Requirements

### Requirement: Only a member inside the gate sees the agent

The agent and every control that opens it SHALL show only when three checks pass: the local feature gate is on, the visitor is a signed-in member, and `GET /v1/labos-agent/access` returns `{ "enabled": true }`. The local gate SHALL be on by default (D1 option A landed, LAB-3344), so `GET /v1/labos-agent/access` (staff and the pilot policy) decides for each member. `localStorage['labos-agent'] = 'off'` SHALL turn the local gate off in that browser. Any other value SHALL keep the gate on. A visitor who fails a check SHALL see no control (absent, not disabled), and a visitor who is signed out or has the local gate off SHALL NOT load the panel code either (LAB-3589, `runtime-platform` spec). The server render and the first client render SHALL show no agent.

#### Scenario: Gate off

- **GIVEN** a signed-in member and the local gate off
- **WHEN** they open a news story
- **THEN** the story shows no "Ask a follow-up"

#### Scenario: Signed-out visitor

- **GIVEN** a signed-out visitor and the local gate on
- **WHEN** they open a news story
- **THEN** the story shows no "Ask a follow-up"

#### Scenario: Member outside the backend gate

- **GIVEN** the local gate on
- **WHEN** the access check returns `{ "enabled": false }`, or fails with no earlier answer
- **THEN** the member sees no agent control

#### Scenario: The access check fails after a yes

- **GIVEN** a member who sees the agent
- **WHEN** a later access check gets a network error, a 5xx or an unreadable body
- **THEN** the agent and an open chat stay
- **AND** a later `{ "enabled": false }`, 401 or 403 takes them away

### Requirement: One call opens the agent with a context

The app SHALL open the agent only through `openAgent({ context })` (`useOpenAgent()`). `context` is `{ page: 'news-story', newsUid, label? }`, `{ page: 'home', label? }`, `{ page: 'intro', introTarget, label?, entryPoint? }` (S3), `{ page: 'member', memberUid }`, `{ page: 'team', teamUid }`, `{ page: 'job', jobUid? }`, `{ page: 'profile' }` (S5, each with `label?`), `{ page: 'events', label? }` (LAB-3500), `{ page: 'candidate', … }` (LAB-3783, see "A candidate has a chat of their own") or absent. `prefill` (optional) SHALL put a first message in the composer. `label` SHALL show in the context chip above the composer and SHALL never go to the API. For a news story, the chip SHALL link to `/?news=<uid>`. LAB-3469 (user decision, 2026-11-30): except on a candidate, the panel SHALL have one current chat (`threadId` and turns, store key `LABOS_AGENT_PANEL_CHAT_KEY`), whatever page it reads, so closing the panel, opening it from another context, or going to another page SHALL not lose the chat. `context` is only the page the agent reads now: the chip shows it, and each turn sends its own `context` to C1. An `openAgent` from any entry point (the corner, Ctrl/⌘ J, "Ask a follow-up", "Ask the agent") SHALL show the current chat with the new context. While the panel is open, a navigation to another path SHALL move the chip to the new page (`pageContextFromLocation`, as the corner does; `pageLocked` on a page the agent can't read), with `readsPage` set as `openAgent` sets it, and SHALL keep the chat and the dock session (`useLabosAgentFollowPage`). A change of the query only (a news story or the job drawer that opens or closes on the same path) SHALL keep the chip, so "Ask a follow-up", which closes the story, keeps the story as context. New chat SHALL start a new thread with no turns. AI Agent (`/ai-search`) keeps its own chat per thread (`labosAgentPageChatKey`). Slices S2 to S5 SHALL reuse this call.

The panel chat SHALL belong to the signed-in member (`panelOwner`). When the member signs out or another member signs in, the store SHALL stop the panel's open stream, drop the panel chat, the sent intro targets (`sentIntroTargets`) and the unreadable pages, and close the panel, before the new member can see any of it.

#### Scenario: Same story again

- **GIVEN** a member closed the agent after a chat about story A
- **WHEN** they open the agent from story A again
- **THEN** the panel shows the same chat with its turns

#### Scenario: Home, then a team page (LAB-3469)

- **GIVEN** a member asked the agent about Protocol Labs on Home
- **WHEN** they open a team page and open the agent
- **THEN** the panel shows the same chat, the chip reads "Team page"
- **AND** the next C1 body has the same `threadId` and `context` `{ page: 'team', teamUid }`

#### Scenario: Another page with the panel open

- **GIVEN** the panel is open on Home with a chat
- **WHEN** the member goes to `/members/<uid>`
- **THEN** the chat stays and the chip reads "Member profile"

#### Scenario: Another member on the same browser

- **GIVEN** member A has a chat in the panel
- **WHEN** member B signs in on the same tab
- **THEN** the panel closes, and when B opens it, A's chat is not there

### Requirement: A candidate has a chat of their own

LAB-3783. `openAgent` SHALL accept `{ page: 'candidate', memberUid, label, hasCv, readsCv }` for one person of the Candidates page. C1 SHALL get `{ page: 'candidate', memberUid }` only: no name, no CV text, no mentions and no intro draft. The panel SHALL keep this chat under its own store key (`candidate:<uid>`), apart from the member's one chat (LAB-3469), which SHALL stay as it was and come back on other pages.

The chat SHALL not be saved: the request SHALL carry `persist: false`, the turn SHALL have no `savedIn`, no thread id SHALL go to browser storage, and Recent chats SHALL not refetch. The panel SHALL show no AI Agent button, no History, no "+" for mentions and no ✕ on the chip, and the chip SHALL show the person's name.

The Candidates page SHALL tell the store which person is open (`useLabosAgentPageCandidate`), since the person is a query param. When another person opens, or the member goes back to the list, leaves the page or signs out, the store SHALL stop an open answer and drop the chat. An open panel SHALL then show the next person's empty chat, with an empty composer. Unsent text about a person SHALL stay in memory while the panel is closed and come back on a reopen, until another person opens or the page reloads; it SHALL never go to the normal chat, nor the normal chat's text to a candidate. The corner, Ctrl/⌘ J and the launch bar SHALL open on the person who is on the page (`currentPageContext`).

The first name SHALL be the first word of the name that is not a title (Dr, Prof, Mr, Mrs, Ms, Mx, Sir, Dame and the like, with or without a dot). The new chat SHALL show "Ask me about <first name>", one line on what the agent read, and the prompts "What are <first name>’s key skills, based on the CV?", "Draft a message to <first name>" and "Summarize <first name>’s CV". This SHALL show only when the agent has the parsed CV (`agentReadsCv` of `GET /v1/candidate-pool` is `true`; a missing value counts as no). Else it SHALL show the draft prompt only. With a stored CV that is still being read, or could not be read, the line SHALL be "I’ve read <first name>’s profile. I can draft a first message from what the profile says.", with no word about a CV. The corner, Ctrl/⌘ J and the button SHALL show the same state. Under them it SHALL say "This chat isn’t saved. It starts over for each person."

An answer SHALL show as text only: a link shows its words, a task-list box shows as `[ ]` or `[x]`, and images, raw HTML and sources do not render. A finished answer SHALL have a Copy button. It SHALL have no thumbs or other feedback control, because the feedback API stores the question and the answer. A C1 404 `CANDIDATE_NOT_FOUND` SHALL show "The agent can’t answer about this candidate right now." for every reason. The agent events SHALL carry `flow` and `pageType` `candidate` and `entryPoint` `candidate-page` or `candidate-cv`, with no question, answer, name or uid of the person, and the panel SHALL have the class `ph-no-capture`. When a panel opened from the button closes and leaves focus nowhere, focus SHALL go to the "Ask the agent" button of the page, with a visible focus ring and no scroll, also when the CV window opened it. The CV window SHALL be gone, with no fade, when the panel opens.

#### Scenario: Next person while an answer streams

- **GIVEN** the agent streams an answer about Ada
- **WHEN** the member steps to Bob
- **THEN** the request stops and the panel shows "Ask me about Bob" with no turns
- **AND** no text of the answer about Ada shows, also when it arrives later

#### Scenario: Back to the normal chat

- **GIVEN** a member with a chat in the panel who asked about Ada on the Candidates page
- **WHEN** they open a team page
- **THEN** the panel shows their normal chat, with no turn about Ada

#### Scenario: An answer with a link and an image

- **WHEN** an answer has a Markdown link and an image
- **THEN** the panel shows the link's words, no link and no image, and loads nothing from the address

### Requirement: Ask a follow-up on a news story

The news story detail SHALL show "Ask a follow-up" at the start of its footer for a member inside the gate. A press SHALL open the agent with `{ page: 'news-story', newsUid: <story uid>, label: <story title> }` and close the story, so the panel is the only layer.

#### Scenario: Member asks about a story

- **GIVEN** a member inside the gate on a story's detail
- **WHEN** they press "Ask a follow-up" and pick "Summarize this story"
- **THEN** the story closes, the panel opens with the story title as context, and the chat request carries `context: { page: 'news-story', newsUid }`

### Requirement: The panel streams an answer with steps and sources

The panel SHALL be a right-hand column (600px by default from 960px wide, resizable from 440px to 720px, see LAB-3429; a full-screen sheet below) with Agent, AI Agent, History, New chat and Close in its header (LAB-3467: the plain Agent title, never tabs, see "One control for the open view"). With no turns it SHALL show the new-chat state (see "The new chat"). Each turn SHALL show the member's message, then the agent's steps while it works, then the streamed Markdown answer. A finished answer SHALL show its LabOS items (a news item links to `/?news=<uid>`) and its web pages as one sources pill (LAB-3485), and its follow-up questions as buttons. The pill SHALL show the first letters of the first 3 sources (the refs carry no picture) and "N sources" ("1 source" for one). N SHALL be the number of rows in the list: the C1 refs, then the web pages that "Each source shows once" keeps; the turn applies that rule again, so the pill and the list never differ. A press SHALL open the list in a popover titled "Sources", with one row per source (a letter mark, the title, the label from "Sources show readable labels", and an arrow); the list SHALL not be open by default. Esc or a press outside SHALL close it; an open list SHALL take Esc before the panel. A row SHALL open as before (see "A LabOS source opens in the same tab and keeps the chat") and send `agent-source-clicked`; a LabOS row SHALL also close the list. The pill SHALL show under the answer, its directory results and its cards, and above the follow-up questions, and SHALL not show for an answer with no sources or while the answer streams. A press on the pill SHALL send no message. The panel and AI Agent (the same `LabosAgentTurn`) SHALL both show it. The composer SHALL send on Enter, accept up to 2000 characters, and turn into Stop while an answer streams. Esc inside the panel SHALL close it.

#### Scenario: Answer with web sources

- **WHEN** the answer used web search
- **THEN** the turn shows "N sources", and its list shows each web page by its domain, and each opens in a new tab

#### Scenario: The pill counts the rows of the list (LAB-3485)

- **GIVEN** an answer with the team ref "Textile" (`externalUrl` `https://www.textile.io`), a news ref, and the web sources `https://textile.io/`, `https://example.com/a` and `https://example.com/a`
- **THEN** the pill shows "3 sources"
- **WHEN** the member presses it
- **THEN** a popover titled "Sources" lists 3 rows, and `agent-sources-opened` goes out with `sourceCount` 3

#### Scenario: No sources, or still streaming (LAB-3485)

- **GIVEN** an answer with no sources, or an answer that still streams
- **THEN** the turn shows no sources pill

### Requirement: A LabOS source opens in the same tab and keeps the chat

A source ref with a LabOS link SHALL open with the client router (`router.push`), not a full page load, so the chat in the store stays (LAB-3298, D1). A LabOS link is a relative `directoryLink`, or a full URL on the app's own origin; the panel SHALL use its path, query and hash. A `/home` path SHALL become `/` (`/home?news=<uid>` becomes `/?news=<uid>`), so the link skips the 308 redirect. A Ctrl, Cmd, Shift or Alt click SHALL keep the browser default. A web link SHALL open in a new tab.

#### Scenario: Open a news source from the panel

- **GIVEN** an answer lists a news ref with `directoryLink` `/?news=<uid>`
- **WHEN** the member clicks it
- **THEN** the app goes to `/?news=<uid>` with no page load
- **AND** the chat and its turns stay in the panel

### Requirement: A failed or stalled answer offers Retry

When the request fails before the stream starts, or the connection breaks, the turn SHALL show a plain message for the error code (`AGENT_NOT_ENABLED`, `NEWS_NOT_FOUND`, `RATE_LIMITED` with `retryAfterSeconds`, 401, other) and a Retry button. The daily limit (a 429 `RATE_LIMITED`, see "The daily message limit") SHALL show no Retry. When the answer ends with the backend's stalled notice, the turn SHALL show Retry and no follow-ups. Retry SHALL send the same message again in place of the failed turn.

#### Scenario: Hard error, then Retry

- **GIVEN** the connection breaks while the agent answers
- **WHEN** the member presses Retry
- **THEN** the agent sends the same message again and the error message goes away

### Requirement: The daily message limit

LAB-3358 (Vova's values, Nov 30): C1 SHALL accept at most 50 messages per member per UTC day, from the panel and AI Agent alike (one count); the backend resets it at 00:00 UTC. The 51st message SHALL get a 429 before any stream, with a `Retry-After` header and the body `{ code: "RATE_LIMITED", message, limit, resetAt }` (`resetAt`: ISO 8601, the next 00:00 UTC). `toError` SHALL keep `limit` (a positive integer) and `resetAt` (a date) and drop bad values; it SHALL read `Retry-After` only when the body has no `retryAfterSeconds` (the browser reads the header only if the API exposes it). The turn, in the panel and on AI Agent (the same `LabosAgentTurn`), SHALL show "You've reached today's limit of <limit> messages to the agent. You can ask again after <time>." in the same error line, where `<time>` is `resetAt` as a short time in the member's own time zone ("4:00 PM"), with " tomorrow" after it when that falls on the member's next day (`dailyLimitText`, `services/labos-agent/labos-agent.rate-limit.ts`; copy in `LABOS_AGENT_DAILY_LIMIT_TEXT`). With no `limit`, or no `resetAt` and no readable `Retry-After`, it SHALL show the body's `message`, else "You've reached today's message limit for the agent. Try again later." The turn SHALL show no Retry, the composer SHALL stay usable, and no toast SHALL show. Any other 429 (the per-IP throttler, with no `RATE_LIMITED`) and every 5xx SHALL keep the plain message and Retry. `agent-answer-failed` SHALL carry `errorType` `rate-limited` and `status` 429 for the daily limit; any other 429 stays `http-4xx`. The mock client (`labos-agent-api` = `mock`) SHALL answer a message that contains "limit" with this 429, so QA can see the state with no real calls.

#### Scenario: The 51st message of the day

- **GIVEN** the member sent 50 messages to the agent today (UTC)
- **WHEN** the member sends another one, in the panel or on AI Agent
- **THEN** C1 answers 429 `RATE_LIMITED` with `limit` 50 and `resetAt` the next 00:00 UTC, before any stream
- **AND** the turn says "You've reached today's limit of 50 messages to the agent. You can ask again after <local time>."
- **AND** the turn has no Retry, and the composer still takes a message

#### Scenario: A 429 from the throttler

- **GIVEN** the per-IP throttler answers C1 with a 429 that has no `RATE_LIMITED`
- **THEN** the turn shows "The agent did not finish the answer." and Retry, as for any other failure

### Requirement: Each source shows once

As a guard next to the backend fix, `normalizeChatBody` SHALL drop a web source (`sources`) when a C1 ref already points to the same page (LAB-3298, D2). The compare SHALL use the ref `externalUrl`, `directoryLink` and `url`; a relative link reads against the app origin; `www.`, a trailing slash and the hash do not count; the query counts. A web source on the app's own origin SHALL drop out, and a web source that comes twice SHALL show once. The order SHALL stay.

#### Scenario: A team ref and its website

- **GIVEN** C1 sends a team ref "Textile" with `externalUrl` `https://www.textile.io` and the web source `https://textile.io/`
- **THEN** "Sources" lists the team ref only

### Requirement: Each proposed edit shows an action card

A finished answer SHALL show one action card for each proposal in the C1 `proposals` list (profile fields, experience add or change, team edit, a job for review). A card SHALL show the proposal title and, for each change, the label and the old and new values. An empty value SHALL read "Empty". The card SHALL show Confirm and Cancel. Nothing SHALL save before Confirm (D2). Confirm and Cancel SHALL call C2 with only `proposalId` and `decision`. While C2 runs, the buttons SHALL be disabled, so a double press sends one request. A card SHALL be used once: after done, cancelled, a 403 or a final error, it SHALL have no buttons. Card state SHALL live with its turn in the store, so it SHALL survive close and reopen from the same context. The client SHALL drop a proposal that has no id, an unknown tool or no changes.

`decide` SHALL check the card state in the store before it calls C2. It SHALL run only from `pending` or a retryable `error`. Two calls in the same tick SHALL send one request. A call after `done`, `cancelled`, `forbidden` or a final error SHALL do nothing.

The HTML fields (`bio` of `update_my_profile`, `longDescription` of `update_team`, `description` of `add_experience` and `update_experience`, `descriptionHtml` of `submit_job`, `description` of `submit_event`) SHALL show as plain text (`htmlToPlainText` in `utils/html`), cut at 300 characters with "…". The card SHALL never render a value as HTML.

A `submit_job` card (LAB-3615) and a `submit_event` card (LAB-3620) make a new item, so each change SHALL show only its new value, with no old value and no arrow.

After `expiresAt`, a pending card SHALL show no buttons and SHALL show "This change expired. Nothing was saved. Ask the agent again." A timer SHALL close an open card at `expiresAt`.

Accessibility: the card SHALL be an `<article>` named by its title. Each card SHALL keep one `role="status"` region mounted from the first render. Only its text SHALL change (done, cancelled, forbidden, error, expired). When a decision ends, focus SHALL move to that region.

#### Scenario: Confirm saves the edit

- **GIVEN** an answer with a proposal to change the bio
- **WHEN** the member presses Confirm
- **THEN** the card shows Saving, C2 gets `{ proposalId, decision: 'confirm' }`, and the card shows the C2 `summary` with no buttons

#### Scenario: Cancel

- **WHEN** the member presses Cancel
- **THEN** C2 gets `decision: 'cancel'` and the card shows "Cancelled. Nothing was saved." with no buttons
- **AND** a failed Cancel still closes the card, because the backend wrote nothing and the proposal expires

#### Scenario: Not allowed

- **WHEN** C2 answers 403 `ACTION_NOT_ALLOWED` (for example, the member's caps changed or the backend cannot read them)
- **THEN** the card shows "You cannot make this change. Nothing was saved." with no buttons

#### Scenario: Error with Retry

- **WHEN** C2 gives no answer, a 401 or a server error
- **THEN** the card shows a message and Retry, and Retry sends Confirm again
- **AND** for 404, 410 and 422 the card shows a message (with the 422 `message`) and no Retry

#### Scenario: The proposal is already closed (409)

- **WHEN** C2 answers 409 `PROPOSAL_CLOSED`
- **THEN** the card reads the stored `status` from the body
- **AND** `done` shows the done state with "This change is already saved."
- **AND** `cancelled` shows "Cancelled. Nothing was saved."
- **AND** `failed` shows "The change did not go through." with no Retry
- **AND** no `status`, `pending` or an unknown value shows "This change may already be saved. Check your profile." with no Retry

#### Scenario: The proposal expired

- **GIVEN** a pending card
- **WHEN** `expiresAt` passes
- **THEN** Confirm and Cancel go away and the card says that the change expired

### Requirement: Sources show readable labels

Under "Sources", each C1 ref SHALL show a readable label for its type: "LabOS news", "Team", "Project", "Member" or "Web" (types `news`, `team`, `project`, `member`, and `external` or `web`). An unknown type SHALL show with a capital first letter. The panel SHALL never show the raw type. A web ref SHALL keep a real page title (`searchWeb` refs carry one). When the title of a web ref is empty or is a URL (`external` refs carry the URL), the ref SHALL show the domain of its link (with no `www.`) as its title, not the raw URL. A web ref with no valid link SHALL keep its title (LAB-3298, D8).

#### Scenario: A team ref and an external ref

- **GIVEN** an answer has a `team` ref "Textile" and an `external` ref to `https://www.textile.io/blog`
- **THEN** the team ref shows "Textile" with the label "Team"
- **AND** the external ref shows "textile.io" with the label "Web"

### Requirement: Eligible members can ask the agent for an intro draft

Next to "Request an intro" (`RequestIntroEntry`), the page SHALL show "Ask the agent" only when `useIntroRequestEligibility().canRequest` is true and the member passes the agent gate (`useLabosAgentAccess()`) (S3-R10). The team page header and the member page header SHALL not show "Ask the agent" (`showAskAgent={false}`); each shows "Request an intro" alone. A press SHALL call `openAgent({ context, prefill })` with `context` `{ page: 'intro', introTarget: { type, uid }, label: 'Intro to <name>', entryPoint }`. `type` SHALL be lower case (`member` or `team`). The composer SHALL hold the first message "Help me write an intro request to <name>." The member SHALL be able to change it before they send. The C1 `context` SHALL be `{ page: 'intro', introTarget: { type, uid } }` only. `label` and `entryPoint` SHALL never go to the API. LAB-3469: "Ask the agent" SHALL continue the panel's current chat, with the intro target as context; it does not start a new chat. A second press for the same context SHALL keep the text the member already typed in the composer. A press for another context (another intro target) SHALL replace unsent text with its own first message and clear the mention chips, so the composer matches the page chip. A C1 404 `INTRO_TARGET_NOT_FOUND` SHALL show "The agent cannot find this member or team." with Retry and no card.

#### Scenario: Eligible member inside the gate

- **GIVEN** a member who can request intros and passes the agent gate
- **WHEN** "Request an intro" shows with "Ask the agent"
- **THEN** a press opens the agent with "Help me write an intro request to <name>." in the composer

#### Scenario: Member page header

- **GIVEN** a member who can request intros and passes the agent gate
- **WHEN** they open a member page
- **THEN** the header shows "Request an intro" and no "Ask the agent"

#### Scenario: Other members

- **WHEN** the member cannot request intros, or the agent gate is closed for them
- **THEN** the page shows no "Ask the agent"

#### Scenario: Team page header

- **GIVEN** a member who can request intros and passes the agent gate
- **WHEN** they open a page for a team they do not belong to
- **THEN** the header shows "Request an intro" and no "Ask the agent"

### Requirement: Each intro draft shows a draft card

A finished answer SHALL show one draft card for each item in the C1 `drafts` list. The client SHALL keep only whole drafts with `kind` `intro`, a `draftId`, a target with `type`, `uid` and `name`, and `text`. It SHALL not allow `minLength` below 20 or `maxLength` above 3500. A card SHALL show "Intro request to <name>" and the text in an edit field (S3-R11). Send SHALL be off below `minLength` (trimmed). The field SHALL stop at `maxLength`. Send SHALL call `createIntroRequest` with exactly `{ type: 'MEMBER' | 'TEAM', targetId, text }` (S3-R12). The body SHALL carry no `source` and no `draftId`. One press SHALL send one request. Send SHALL be off while the request runs and SHALL be gone after a 200 (S3-R13). `sendDraft` SHALL check the card state in the store, so two calls in one tick send one request. Cancel SHALL close the card and send no request (S3-R14). Draft card state, with the edited text, SHALL live with its turn in the store. After a 200, every "Request an intro" for the target SHALL show "Intro requested". When a later `done` turn has a draft for the same target, an older card with no state, `open` or `error` SHALL show "Replaced by a newer draft" with no field, no Send and no Cancel (`replacedDraftIds` in `labos-agent.open-cards.ts`, LAB-3362). Two drafts for one target in the same turn do not replace each other. A sent, cancelled, sending or forbidden card keeps its state.

The card SHALL show the C3 errors and keep the edited text (S3-R15):

| C3 answer        | Card                                                                               |
| ---------------- | ---------------------------------------------------------------------------------- |
| 200              | "Your request is received. Someone from the team will reach out." The card closes. |
| 401              | "Sign in again, then press Send. Your text is kept." Send stays.                   |
| 403              | The API `message`. Send is gone.                                                   |
| 404              | The API `message` (`Member not found` or `Team not found`). Send stays.            |
| 422              | "The request could not be sent. Try again." Send stays.                            |
| 429              | "Try again in a moment." Send stays.                                               |
| 5xx or no answer | "The request could not be sent. Try again." Send stays.                            |

A C1 answer with `drafts: []` (a refusal) SHALL show the answer and no card. Accessibility (as the S2 action card): the card SHALL be an `<article>` named by its title, with one `role="status"` region mounted from the first render. After a send ends or a Cancel, focus SHALL move to that region.

While an intro card waits (the `openCards` rule: in a `done` turn, not sent, not cancelled, not replaced, no intro for its target yet), each C1 message SHALL carry a top-level `introDraft: { target: { type, uid }, text }` for the newest waiting card (contract change 4, section 11, LAB-3362). `text` SHALL be the current card text with the member's edits, trimmed, at most 3500 characters. The client SHALL send no `introDraft` when no card waits or when the text is empty after trim. After Send or Cancel, the next message SHALL carry no `introDraft` (C4-R7). LAB-3469: since the panel keeps one chat across pages, a message whose `context` is the intro page of another target (`introDraftFor`) SHALL carry no `introDraft`: it asks for a new intro, not a change to the waiting card, which keeps its Send. The draft text SHALL never go into an event or a log (C4-R8); `agent-message-sent` keeps `messageLength` of the message only (V0-R8).

#### Scenario: Two revisions of a draft (LAB-3362)

- **GIVEN** an intro card that waits
- **WHEN** the member asks for a change 2 times, and each answer has a new draft for the same target
- **THEN** only the newest card has Send and Cancel
- **AND** the 2 older cards show "Replaced by a newer draft"
- **AND** the next C1 body has `introDraft` with the newest card text

#### Scenario: Ask the agent to change a waiting draft

- **GIVEN** an intro card that waits, and the member edited its text
- **WHEN** the member sends "make it shorter"
- **THEN** the C1 body has `introDraft` with the card target and the edited, trimmed text
- **AND** `agent-message-sent` has `messageLength` 15 and no draft text
- **AND** after Send or Cancel on the card, the next C1 body has no `introDraft`

#### Scenario: Edit and send

- **GIVEN** an answer with an intro draft
- **WHEN** the member edits the text and presses Send
- **THEN** `POST /v1/intro-requests` gets `{ type, targetId, text }` with the trimmed edited text
- **AND** the card shows "Your request is received. Someone from the team will reach out." with no Send

#### Scenario: Send fails

- **WHEN** C3 answers 429
- **THEN** the card shows "Try again in a moment." and the field keeps the edited text

### Requirement: The corner and Ctrl/⌘ J open the agent on signed-in pages

For a member who passes the agent gate (`useLabosAgentAccess()`), `GlobalFeedback` SHALL show `LabosAgentCorner` in the place of the feedback button: one pill with an Agent tab and a Feedback tab (S5-R1). It SHALL show on the pages where the feedback button shows (signed in, not AI Apps, not bare routes). A member outside the gate, with the gate off, or signed out SHALL see the feedback button as before, or nothing when signed out. Until `GET /access` returns, `useLabosAgentAccessState()` SHALL be `'unknown'`, and the page SHALL show neither the corner nor the feedback button (no flash). With no earlier answer, a failed access check SHALL retry once after 1 second and stay `'unknown'` until then, and SHALL then count as `'off'` until a check answers, also while a later check runs. Only `GlobalFeedback` SHALL count the first failure as `'off'`, so the feedback button does not wait for the retry; a good retry SHALL then show the corner. A failed refetch SHALL keep the last answer (LAB-3783). A member who hid the feedback button SHALL see the Agent tab only. The Agent tab and Ctrl/⌘ J SHALL call `openAgent({ context })` with the current page from `pageContextFromLocation` (S5-R3). Ctrl/⌘ J SHALL toggle the panel. It SHALL not match with Shift or Alt, on a held key, during IME input, in a text field outside the agent panel (an input, a textarea, a select or an element with a `contenteditable` attribute), or over a blocking dialog (`isBlockingDialogOpen()`). The feedback drawer is an exception. The key listener SHALL run only for a member with agent access, and `preventDefault` SHALL run only on a match. One slot: when the agent opens, the feedback drawer SHALL close, and when the drawer opens, the agent SHALL close. The corner SHALL step aside while either is open. Escape SHALL close the panel, and focus SHALL go back to the Agent tab (S5-R5). The panel SHALL listen for Escape on `window` in the capture phase, so Escape over the story closes the panel only.

#### Scenario: Pilot member on a member page

- **GIVEN** a member with agent access on `/members/<uid>`
- **WHEN** they press Ctrl J (Windows) or ⌘ J (Mac)
- **THEN** the agent opens with the chip "Member profile"

#### Scenario: Member outside the pilot

- **WHEN** the access check returns `{ "enabled": false }`
- **THEN** the page shows the feedback button and no Agent tab
- **AND** Ctrl J goes to the browser

#### Scenario: Ctrl J in a page text field

- **WHEN** the focus is in a text field on the page
- **THEN** Ctrl J does not open the agent

### Requirement: A launch bar in SiteHeader promotes the agent

LAB-3486 (Polina's copy and the Dec 1 decisions; copy updated in LAB-3501). For a member with agent access (`useLabosAgentAccessState()` `'on'`), the launch bar slot of `SiteHeader` (`LaunchBar`, above the navbar, on every page with the site header, so not on bare routes) SHALL show `LabosAgentLaunchBar` in the place of the MCP launch bar, also when the member has an MCP connection: the "New" pill (hidden on phones), "Meet the LabOS agent. Ask it anything about the network, or have it complete a LabOS task for you.", a "Try it" button with the arrow, and a close button, in the MCP bar's layout. A member with `'off'` SHALL keep the MCP launch bar as it was (`openspec/specs/mcp-settings/spec.md`). While access is `'unknown'`, or while the bar's flag is not known, the slot SHALL show no bar (no flash). The two bars SHALL never show at once. "Try it" SHALL open the agent as the corner's Agent control does: the feedback drawer closes, and `openAgent` gets the current page from `pageContextFromLocation`, `pageLocked` on a page the agent can't read, and `entryPoint` `launch-bar`. It SHALL not navigate. On AI Agent (`/ai-search`) it SHALL put focus in the page's composer (`labos-agent-page-focus`) instead, as Ctrl/⌘ J does there. "Try it" SHALL not close the bar; only ✕ SHALL, once per member across devices, with the one-time flag `labos_agent_launch_bar` (`useOneTimeCallout`). It is a new key, so a member who closed the MCP bar (`mcp_launch_bar`) still sees the agent bar once. A member with agent access who closed the agent bar SHALL see no launch bar (not the MCP bar). The bar SHALL send no `mcp-hint-*` event and no event of its own; the open sends `agent-dock-opened` with `entryPoint` `launch-bar`.

#### Scenario: Try it on a member page

- **GIVEN** a member with agent access on `/members/<uid>` who did not close the agent launch bar
- **WHEN** they press "Try it"
- **THEN** the agent opens with the chip "Member profile", and `agent-dock-opened` goes out with `entryPoint` `launch-bar`
- **AND** the bar stays until they press ✕

#### Scenario: Member without agent access

- **WHEN** the access check returns `{ "enabled": false }`
- **THEN** the MCP launch bar shows as before (for members with `mcp.connect` and no connection), and the agent launch bar does not

### Requirement: Each page type maps to one context

`pageContextFromLocation(pathname, search, currentUid)` SHALL map (S5-R6): `/?news=<uid>` to `news-story`; `/` to `home`; `/members/<uid>` to `member` (the member's own uid to `profile`); `/settings/profile` to `profile`; `/teams/<uid>` and its sub-pages to `team`; `/jobs/openings/<uid>` to `job` with the uid; `/jobs?job=<uid>` (the job drawer) to `job` with the uid; `/jobs` to `job` with no uid; `/events` and its sub-pages except `/events/embed` to `events` with no id, also with the event drawer open (`?event=`), since the agent reads no event record (LAB-3500). A malformed URI part SHALL give no context and SHALL not throw. Other pages SHALL get no context and no chip. Labels SHALL be page types ("Member profile", "Team page", "Job post", "Jobs", "Your profile", "News story", "Home", "Events"), never names. `toChatContext` SHALL send each page with its id only (contract change 3, section 9.2; S5-C25 to S5-C27, S5-C30): `{ page: 'member', memberUid }`, `{ page: 'team', teamUid }`, `{ page: 'job', jobUid }`, `{ page: 'job' }` on `/jobs`, and `{ page: 'profile' }` with no id on `/settings/profile` and on the member's own `/members/<uid>`, and `{ page: 'events' }` with no id on the Events pages (LAB-3500; the backend accepts it from `pln-directory-portal` #3832). `label` and `entryPoint` SHALL never go to the API.

#### Scenario: A team page goes to C1 with its id

- **GIVEN** a pilot member on `/teams/t-1`
- **WHEN** they open the agent and send a message
- **THEN** the C1 `context` is `{ page: 'team', teamUid: 't-1' }`

### Requirement: The agent cannot read the page

When C1 gives 404 `MEMBER_NOT_FOUND`, `TEAM_NOT_FOUND` or `JOB_NOT_FOUND` (contract 9.3), the turn SHALL show "The agent cannot read this page. Remove the page chip and ask again." (S5-C29). The turn SHALL keep the member's text. An empty composer SHALL get the text back once only (`textRestored` on the turn). The page SHALL be marked unreadable for the tab (`unreadablePages`, by `contextKey`; LAB-3469: the page, not the chat, since one chat spans pages). When the member opens the panel on that page again (or goes back to it with the panel open), the composer SHALL stay empty, and the chip SHALL be off (`readsPage` false), so the next send has no `context`. Other pages open with the chip on.

#### Scenario: Unknown team

- **GIVEN** a pilot member on a team page that C1 cannot find
- **WHEN** they send a message
- **THEN** the panel shows "The agent cannot read this page. Remove the page chip and ask again."
- **AND** the composer holds their text

### Requirement: The agent works over the news story

A dialog SHALL stop the corner and Ctrl/⌘ J, except a dialog that is a page to read (S5-R1, S5-R3). A page dialog SHALL mark itself with a hidden `data-labos-agent-passthrough` element (`services/labos-agent/labos-agent.dialogs.ts`). Only the news story modal (`NewsDetailModal`) has the marker. Any other dialog SHALL block, also a dialog inside the story. When the panel opens over the story, it SHALL show above the story (`.overModal`). The panel SHALL portal to `document.body`. From 960px, the corner SHALL show above the story, collapsed, with the Agent tab only. Below 960px, the corner SHALL stay under the full-screen story; Ctrl/⌘ J still works.

#### Scenario: Ctrl J over a story

- **GIVEN** a pilot member with a news story open
- **WHEN** they press Ctrl J
- **THEN** the agent opens above the story with the chip "News story"

#### Scenario: Ctrl J over a share dialog

- **WHEN** a dialog without the marker is open
- **THEN** Ctrl J does not open the agent

### Requirement: The key hint shows only with keys

The Agent tab SHALL show the key hint only on a device with a mouse or trackpad and a screen 640px or wider (`useShowsKeyHint`, `(any-pointer: fine) and (min-width: 640px)`). The hint SHALL be "⌘J" on a Mac and "Ctrl J" on other systems. `aria-keyshortcuts` SHALL stay on all devices.

### Requirement: The member can remove the page context

The context chip SHALL read "[page glyph] Context <label> ✕" (LAB-3429 Decision 4), with the title "The agent reads <label> with every question" and a ✕ button "Stop reading <label>" (S5-R4). After ✕, the store SHALL set `readsPage` to false, the C1 request SHALL have no `context` field, and the empty state SHALL drop the page's own cards (LAB-3473: the general cards stay). The chip SHALL then stay in its slot as a dashed button "[page glyph] Not in context <label> +" (accessible name "Let the agent read <label> again"); one press SHALL set `readsPage` back to true. Each `openAgent`, and each move of the chip to a new page (LAB-3469), SHALL set `readsPage` to true. The chat SHALL stay.

#### Scenario: Remove the story chip

- **GIVEN** the agent opened on a news story
- **WHEN** the member presses ✕ on the chip and sends a message
- **THEN** the C1 body has no `context`
- **AND** the chip reads "Not in context News story +", and one press on it reads the story again

### Requirement: A page the agent can't read says so

When the corner or Ctrl/⌘ J opens the agent on a page the agent can't read (`isUnreadablePage`: `/settings` and its sub-pages except `/settings/profile`, and `/notifications`), `openAgent` SHALL get `pageLocked: true`. The context is `null` there, so C1 gets no `context`. The chip slot SHALL show "[lock] Can’t read this page" with nothing to press (LAB-3429 Decision 4). Other pages with no context (forum, projects) SHALL show no chip, as before. The Events pages have a context (LAB-3500). The design names "settings and messages"; the Directory's messages are its notifications.

#### Scenario: Open the agent on email settings

- **GIVEN** the member is on `/settings/email`
- **WHEN** they open the agent from the corner
- **THEN** the chip row shows "Can’t read this page" with no button, and the next C1 body has no `context`

### Requirement: The mock gives intro drafts

For `context.page` `intro`, the mock C1 SHALL give one draft for the context target. For a message with "not eligible", it SHALL give `drafts: []` and a refusal. For a target uid that starts with `missing`, it SHALL give a 404 `INTRO_TARGET_NOT_FOUND`. S5: for the `member`, `team` and `job` pages, the answer SHALL name the page. For a `memberUid`, `teamUid` or `jobUid` that starts with `missing`, it SHALL give a 404 `MEMBER_NOT_FOUND`, `TEAM_NOT_FOUND` or `JOB_NOT_FOUND`. The mock replaces C1 only. Send on a draft card SHALL call the real C3.

### Requirement: The API sits behind one client with a mock

All agent calls SHALL go through `getLabosAgentClient()`. The live client SHALL call C1, C2 and the access check with `customFetch` (the member's session). The live client SHALL be the default (`LABOS_AGENT_MOCK_BY_DEFAULT = false`). `localStorage['labos-agent-api'] = 'mock'` SHALL select the mock in one browser: scripted answers, no network and no member data. While the mock is on, the panel header SHALL show a "Mock answers" label. The mock SHALL break the connection for a message with "error", stall for "stall", and use web sources for "web". It SHALL propose a profile edit for "edit profile" and a team edit for "edit team". For "forbidden", it SHALL propose a team edit that gets a 403 on Confirm. For "save fails", the first Confirm SHALL get no answer. A second C2 call on a closed proposal SHALL get a 409 `PROPOSAL_CLOSED` with the stored `status`. The mock `bio` SHALL be HTML, like the real field. QA can test each path.

### Requirement: The agent sends the v0 agent events

The agent SHALL send the 10 v0 events of the LAB-3297 spec (V0-R1), the 2 LAB-3429 events (`agent-open-ai-search-clicked`, which LAB-3457 changed, and `agent-panel-resized`, below), and the LAB-3485 `agent-sources-opened` (below), through `useLabosAgentAnalytics` (`analytics/labos-agent.analytics.ts`), with the names in `LABOS_AGENT_ANALYTICS_EVENTS`: `agent-dock-opened`, `agent-dock-closed`, `agent-message-sent`, `agent-answer-shown`, `agent-answer-failed`, `agent-source-clicked`, `agent-action-proposed`, `agent-action-confirmed`, `agent-action-cancelled` and `agent-action-failed`. Every event SHALL carry `flow`, `entryPoint`, `pageType`, `conversationId` and `loggedInUserUid`. `conversationId` SHALL be a random UUID that the store makes for each dock session (`session` in `services/labos-agent/store.ts`). A closed panel, or a new context in the open panel (`openAgent`), SHALL start a new session. LAB-3469: the chip that follows a navigation with the panel open SHALL keep the session. `openAgent` SHALL take `entryPoint` (`news-story`, `intro-entry`, `corner`, `shortcut`, `launch-bar` (LAB-3486) or `activation-email` (LAB-3547, the M1 email's `?agent=profile` link, `openspec/specs/profiles/spec.md`); `candidate-page` or `candidate-cv` (LAB-3783); default `corner`). LAB-3457: every event SHALL carry `surface`: `panel` for the panel, `page` for AI Agent (`useLabosAgentAnalytics('page')`). Page events SHALL use the page session (`pageSession` in the store, `entryPoint` `ai-search-page`, a new `conversationId` for each page chat, `startPageSession`), never the dock session, and the page's counts SHALL go to the page session (`countSession(field, by, 'page')`). `LabosAgentRoot` SHALL send `agent-dock-opened` and `agent-dock-closed` through `useLabosAgentDockEvents`, for every way to open the panel. Each card SHALL send at most one `agent-action-cancelled` (V0-R6): when the member presses Cancel, or when New chat discards the card while it still waits. A panel close SHALL send no `agent-action-cancelled`; the card stays in the chat for a reopen. A card that shows "Intro already requested" does not wait. A card that shows "Replaced by a newer draft" does not wait and SHALL send no `agent-action-cancelled`; the revision sends a new `agent-action-proposed` (V0-R9). Only a card of a `done` turn waits; the panel shows no card for a turn that is not `done`. An action card in `error` with Retry (`canRetry`) waits. A pending action card past its `expiresAt` does not wait (it shows no buttons). `agent-sources-opened` (LAB-3485) SHALL go out once for each open of an answer's sources list, never on a close, with `sourceCount`, the number on the pill (the rows of the list), and the shared properties and `surface`; it SHALL carry no titles, links or IDs. Its `sourceCount` can differ from the `sourceCount` of `agent-answer-shown`, which counts distinct pages. `agent-answer-failed` SHALL carry `errorType` (`timeout`, `model-error`, `http-4xx`, `http-5xx`, `network`, or `rate-limited` for the C1 daily limit, LAB-3358) and `status`. `agent-message-sent` SHALL carry `mentionCount`, the number of mention chips (V0-R3). `agent-answer-shown` SHALL send the C1 `toolCount`, `usedWebSearch` and `sourceCount` when the final chunk has them. Else it SHALL count the distinct sources of the answer (a page in both lists counts once, as backend PR #3754 does) and leave out the other two (V0-R4). A source ref SHALL link to its `directoryLink` (a LabOS path) or its `externalUrl` (http or https, new tab); `uid` and `url` stay as a fallback for an older body and the mock. The intro events with `source` `agent` SHALL carry the `conversationId` of the session (V0-R2). No event SHALL carry message text, draft text, names, emails, or IDs of members, teams or news (V0-R5). S4 (`agent-draft-copied`, `apply_via`, `job-draft`, `job-apply`) is not in v0. These events SHALL not reach production before Anuj's own yes (LAB-3297).

#### Scenario: Two messages in one session

- **GIVEN** the member opens the agent from a news story
- **WHEN** the member sends 2 messages
- **THEN** one `agent-dock-opened` with `entryPoint` `news-story` and `flow` `news` goes out
- **AND** 2 `agent-message-sent` events go out with `turnIndex` 1 and 2 and the same `conversationId`

#### Scenario: Close, reopen, then Cancel (V0-R6)

- **GIVEN** an answer shows an action card or a draft card
- **WHEN** the member closes the panel, opens it again and presses Cancel
- **THEN** exactly one `agent-action-cancelled` goes out for that card
- **AND** if the member presses Send or Confirm after the reopen, no `agent-action-cancelled` goes out

#### Scenario: Cancel after 2 revisions (V0-R9)

- **GIVEN** 3 intro cards for the same target, from 2 revisions
- **WHEN** the member presses Cancel on the newest card, or presses New chat
- **THEN** exactly one `agent-action-cancelled` goes out

#### Scenario: Open and close with no message

- **WHEN** the member opens the agent and closes it with no message
- **THEN** one `agent-dock-closed` goes out with `turnCount` 0

#### Scenario: Open the sources list twice (LAB-3485)

- **GIVEN** an answer with 2 sources in the panel
- **WHEN** the member presses "2 sources", presses Esc, and presses "2 sources" again
- **THEN** 2 `agent-sources-opened` events go out, each with `sourceCount` 2 and `surface` `panel`, and the panel stays open

#### Scenario: A click on an external ref (V0-R7)

- **GIVEN** an answer has a C1 ref of type `external` (or `web`)
- **WHEN** the member clicks the ref
- **THEN** `agent-source-clicked` goes out with `sourceType` `web`
- **AND** a ref of any other type (`news`, `team`, `project`, `member`) sends `sourceType` `labos`

### Requirement: The member adds context with @ or the + button

`@` at the start of the input or after a space SHALL open the mention picker (S6-F1). The text after `@` up to a space SHALL be the query, up to 30 characters. A space, Esc or a deleted `@` SHALL close the `@` picker (S6-F2). The + button next to the input SHALL open the same picker with its own search field. Its tooltip SHALL be "Add a page, story, team or member (or type @)" (S6-F3). The hint line SHALL be "Mention a page, story, team or member" for an empty query (S6-F4) and "Matching "<query>"" while the member types (S6-F5). The picker SHALL show the groups in this order: Pages, News, Teams, Members. An empty group SHALL not show (S6-F6). The Pages group SHALL have Home, Jobs, Your profile and Events (LAB-3500), and the current page only after the member removed its chip (S6-F7). A search for "Events" SHALL find the Events row. The picker SHALL hide the items that already have a chip (S6-F11), and the fixed row of the page under the panel also while its chip is off, so that page shows once, as "The page you are on" (LAB-3500). Up, Down, Enter and Tab SHALL move and pick. Up and Down SHALL scroll the active row into view; a pointer move over a row SHALL move the highlight and SHALL not scroll the list, so a wheel or trackpad scroll keeps its position (LAB-3500). A row that scrolls under a still cursor SHALL not take the highlight, so Up and Down move one row at a time with the cursor over the list (LAB-3500 QA). Esc SHALL close the picker first, then the panel (S6-F9). After Esc, the same `@` SHALL not open the picker again; a new `@` SHALL open it. While C4 loads and the `@` picker has no row, Enter SHALL do nothing. In `@` mode the composer, and in + mode the search field, SHALL be an ARIA combobox with `aria-expanded`, `aria-controls` (the listbox) and `aria-activedescendant` (the active option id). The search notes SHALL be in a `role="status"` region. The chip row SHALL be a `group` named "What the agent reads".

#### Scenario: Type @ and pick a team

- **GIVEN** the agent panel is open
- **WHEN** the member types "Ask @mock" and picks the team "Mock Labs"
- **THEN** the message is "Ask @Mock Labs " and a chip "Mock Labs" shows

### Requirement: The picker searches with C4

The picker SHALL call C4 (`GET /v1/labos-agent/mentions`, `searchMentions`) 300 ms after the last key, and SHALL show only the response for the current query (S6-F8). A new key SHALL cancel the call in flight. A C4 400, 403, 429 or network error SHALL show "Search is not available. Try again." in the picker, and the input SHALL keep its text (S6-F16). The backend decides which groups come back (members need `member.search.read`, teams need `team.search.read`). The panel SHALL show what comes back. C4 has no query cache.

### Requirement: Mention chips go to C1 as `mentions`

An `@` pick SHALL put `@<name> ` in the message in the place of `@<query>` and add a chip. A + pick SHALL add a chip only (S6-F10). The ✕ on a mention chip SHALL remove the chip and keep the `@name` text (S6-F13). At 5 mention chips, the + button SHALL be off and the picker SHALL show "You can add up to 5 items." (S6-F12). C1 SHALL get a top-level `mentions` array next to `context`, in the order of the chips, with only `type` and `uid`, or `type` and `page` (`home`, `job`, `profile` or `events`). No `label` (S6-F14). A message with no chips SHALL send no `mentions` key. After a send, the mention chips SHALL clear and the page chip SHALL stay (S6-F15). On a C1 404 with `mentionIndex`, the panel SHALL mark that chip, show "The agent cannot read <label>. Remove it and ask again." and give back the chips and the message text once (S6-F17). A 404 with `mentionIndex` SHALL never mark the page unreadable, also when the index is outside the chips. Retry SHALL send the turn's mentions without the failed one.

### Requirement: The placeholder and the no-context line

The placeholder SHALL be "Ask for an intro" when `useIntroRequestEligibility().canRequest` is true (S6-F18), and "Tell it what to update" for other members (S6-F19), so a member who cannot request intros is never offered one (LAB-3474). They are the dock prototype's placeholders (`agentPlaceholder`) without "or paste a link": v0 has no tool that reads a pasted page (the web search tool takes search words, not a URL). Both fit one line at 390px, so there is no narrow variant. The placeholder SHALL not wrap, and the empty composer SHALL show no scrollbar (D7). The "Shift + Enter" hint SHALL hide while the composer is empty and show when it has text (`ChatInput` `hideHintWhenEmpty`, opt-in; other `ChatInput` users keep the hint). While C4 loads, the picker SHALL show "Searching…" (U+2026). When the first turn of a chat had no `context` and no `mentions`, the panel SHALL show the fixed line "I'm not reading any page right now. Add one with + or type @ to point me at a story, team or member." above the first answer, outside its `content` (S6-F20). The line SHALL not show when that turn failed.

### Requirement: The mock answers C4

The mock client SHALL answer C4 with mock pages, news, teams and members only, and accept `mentions` (S6-F21, S6-F22). The query "unavailable" SHALL give a 503. A mention uid that starts with `missing` SHALL give a C1 404 with `mentionIndex`. The answer SHALL list the mentions it read.

### Requirement: The AI mark

The AI mark SHALL be `/icons/ai-search.svg`: the AI Agent pointer, a cursor arrow with a blue gradient from `#4f65f7` to `#56b0e6` (Polina, LAB-3272, Dec 1; it replaces the sparkle). Every place that shows the AI mark SHALL draw the file with its own colors: the header AI badge, the agent corner button and panel, Ask agent buttons, the AI entries and recent chats of search, the AI Agent sidebar, the answer loader and the `AiSearchIcon` component. None of them SHALL fill the mark with a CSS gradient.

#### Scenario: Header AI badge

- **GIVEN** a member on any page
- **WHEN** the header search shows the AI badge
- **THEN** the badge shows the blue pointer next to "AI"

### Requirement: AI Agent opens the same chat on the full page

The panel header SHALL show a labelled action, "AI Agent" with the AI mark, first among the header actions (before History, New chat and ✕) (LAB-3429 Decision 1). Its accessible name SHALL be "Open in AI Agent (new tab)". Until the chat has one saved turn (`savedIn`, see "Agent turns are saved in the shared history") it SHALL be `aria-disabled` with the tooltip "Ask something first, then continue in AI Agent"; then the tooltip SHALL be "Open this chat in AI Agent (new tab)". Below 478px of panel width (a container query) the word SHALL hide and the AI mark SHALL carry the action; the accessible name SHALL stay. On a coarse pointer the hit area SHALL be 44px.

LAB-3457: a press SHALL open `/ai-search/<threadId>` in a new tab, with no opener, where `threadId` is the chat's own thread (the newest saved turn's, so after a `THREAD_NOT_FOUND` restart it is the new thread). AI Agent reads the thread with T2 and goes on in it. Nothing SHALL be copied, saved or asked again: no `/v1/husky/threads` call and no `ai-search-pending-questions:` entry (this replaces the LAB-3429 hand-off, its member scope line and its error line with Retry). A turn that is not saved (stopped or failed) does not count, and a turn still streaming is not in the thread yet. The agent chat SHALL stay as it is.

Each press SHALL send `agent-open-ai-search-clicked` with `questionCount`, the saved turns of that thread in the chat. No question text.

#### Scenario: Two answers, then AI Agent

- **GIVEN** a chat with 2 answers on Home
- **WHEN** the member presses "AI Agent"
- **THEN** a new tab opens `/ai-search/<the chat's threadId>`, which shows the 2 turns, and the agent chat is unchanged

#### Scenario: No saved answer yet

- **GIVEN** a chat whose only answer failed
- **WHEN** the member presses "AI Agent"
- **THEN** nothing opens

### Requirement: The history menu lists recent chats and links to all AI Agents

The panel header SHALL have a History button (accessible name "Agent history", the prototype's history glyph, after "AI Agent"). LAB-3472 (prototype `home-v2-agent-dock` `AgentHistoryMenu`, PR #3733): its menu SHALL open with the heading "Recent chats" and list the member's threads from T1 (`useLabosAgentThreads`, the first page of 20, newest first; old AI search threads too), each row with its title and a relative date of its `updatedAt` (`recentChatWhen`: "Today", "Yesterday", "<n> days ago" up to 6, "Last week" from 7 to 13 days, then the day, "Oct 2", with the year for another year). T1 SHALL be asked only once the menu has opened, and only for a member inside the agent gate. While T1 loads the menu SHALL say "Loading…"; with no rows, "Your conversations will appear here once you start chatting!" (the History rail's text); after a failure, "Your chats could not be loaded." with a "Try again" row that asks again. The rows SHALL scroll inside the 320px popup (at most 360px high). A row SHALL load that thread into the panel as the current chat, the way a reload restores it (see "A reload keeps the panel chat"); the panel leaves its chat as New chat does (V0-R6), and the row of the open chat loads nothing (it counts as activity, LAB-3749). The last row SHALL stay "All AI Agents ↗" (accessible name "All AI Agents (opens in a new tab)"), which SHALL open `/ai-search?history=open` in a new tab with the History rail open (LAB-3429 Decision 2).

#### Scenario: Open a recent chat

- **GIVEN** a member inside the gate with 2 saved chats, updated today and 3 days ago
- **WHEN** they open History in the panel
- **THEN** the menu shows "Recent chats", the 2 titles with "Today" and "3 days ago", and "All AI Agents" last
- **AND** a press on the second row shows that chat in the panel, and the next message goes on in its thread

### Requirement: A reload keeps the panel chat

LAB-3471. Each saved turn of the panel chat (`savedIn`) SHALL write the chat's thread id and the time of its last activity (`{ threadId, activeAt }`, LAB-3749) to `localStorage['labos-agent-panel-thread:<member uid>']` (try/catch; blocked storage keeps the chat for the page load only). New chat SHALL remove it. On the first open of the panel after a page load, for a member inside the gate whose panel chat is empty, the panel SHALL read that member's key only, and, inside the 30 minutes (see "The panel keeps its chat for 30 minutes"), load the thread with T2 (`loadPanelThread`), mapped as AI Agent maps it (`toChatTurns`, `sentDrafts`); the next message SHALL go on in the same thread. While it loads the panel SHALL say "Loading your chat…". A turn that was streaming at the reload is not in the thread, so it is lost. `THREAD_NOT_FOUND` (deleted, or not the member's) SHALL remove the key and leave an empty chat with no error. Any other failure SHALL show "This chat could not be loaded." with "Try again", and keep the key. A message sent while it loads (or after the failure) SHALL win: the load's answer is dropped. A key of another member SHALL never be read, and the backend answers `THREAD_NOT_FOUND` for a thread that is not the member's.

#### Scenario: Reload

- **GIVEN** a member with a saved answer in the panel
- **WHEN** they reload the page and open the agent
- **THEN** the panel shows the chat, and the next C1 body has the same `threadId`

#### Scenario: The saved thread is gone

- **WHEN** T2 answers 404 `THREAD_NOT_FOUND` for the stored thread
- **THEN** the panel starts an empty chat, with no error, and the key is removed

### Requirement: The panel keeps its chat for 30 minutes

LAB-3749 (Oleg, 2026-12-22: a sliding window). The panel chat SHALL stay for 30 minutes since its last activity (`LABOS_AGENT_PANEL_WINDOW_MS`). Activity is a message sent (Retry too), an answer finished, or a chat opened by the member (a Recent chats row, or Try again after a failed load). The row of the open chat counts too, and loads nothing. A reopen, a page change and a restore after a reload are no activity. A restore SHALL not write the stored value, so it never replaces a newer one from another tab.

`openAgent` SHALL check the window when a closed panel opens, with or without a reload. At 30 minutes or more the panel SHALL open on a fresh chat in a new thread. The old chat stays in History. An open panel SHALL never change: its next message goes on in the same thread. AI Agent (`/ai-search`) has its own chats and does not share this state: a message there does not start the 30 minutes of the panel again.

A stored value with no time (from before LAB-3749), a broken one, or one with a time 30 minutes or more in the future SHALL count as expired, with no error. A time less than 30 minutes in the future (the clock went back) SHALL keep the chat.

Nothing the member can still use SHALL be lost:

- A running answer, and a card that is being saved or sent, SHALL keep the chat past 30 minutes. The end of the answer starts the window again.
- An intro card that waits with the member's edits SHALL keep the chat in this tab, because the edits are only there. Any other waiting card SHALL not: from History an open intro card still sends (C5), and an action card expires on the server after 15 minutes. An expired chat SHALL send no `agent-action-cancelled`.
- Unsent text and its mention chips SHALL stay through a close, in the same chat or the fresh one (`panelDraft`, in memory: a reload drops it). They SHALL go when the member changes. "Ask the agent" for another target replaces them, as in an open panel. Text that the app put in the composer and the member did not change is not unsent text, and a close drops it: a prefill or the text of a new-chat card, with no mention chips; and the text of a failed message that the panel put back (S5-C29, S6-F17), with the same chips it put back.
- When the last message has no saved answer (failed or stopped), it is not in History, so its text and chips SHALL go to the composer of the fresh chat, unless there is unsent text.

Tabs share the stored value, and the last tab with activity owns it. A tab's own chat SHALL follow the last activity in that tab. When that is over, the open SHALL look at the stored value, and load the other tab's chat when it is inside its 30 minutes. New chat SHALL stay empty on a reopen in its tab, whatever the age of the chat before it.

#### Scenario: Reopen after 30 minutes in a tab left open

- **GIVEN** a member whose last answer finished 30 minutes ago, with the panel closed
- **WHEN** they open the agent
- **THEN** the panel shows the new chat, the next message starts a new thread, and the old chat is in Recent chats

#### Scenario: Unsent text

- **GIVEN** a chat with "half typed" in the composer, closed 31 minutes ago
- **WHEN** the member opens the agent
- **THEN** the panel shows the new chat with "half typed" in the composer

#### Scenario: The other tab is active

- **GIVEN** a tab whose chat had its last activity 40 minutes ago, and another tab with a message 5 minutes ago
- **WHEN** the member opens the agent in the first tab
- **THEN** the panel loads the chat of the other tab

### Requirement: The member resizes the agent slot

From 960px window width, the member SHALL resize the agent slot by its left edge (`LabosAgentResizeHandle`, a focusable `separator` "Resize the agent panel") (LAB-3429 Decision 3). The default width SHALL be 600px, the minimum 440px and the maximum 720px, and the page behind SHALL keep at least 480px (`maxWidthFor`). Idle, the edge SHALL be just the border; on hover the cursor SHALL change and a 2px brand rule SHALL show; while dragging (and on keyboard focus) the rule SHALL stay solid and the page SHALL not select text. A double-click SHALL reset to 600px. With focus on the edge, ← and → SHALL resize by 24px (Shift: 96px), and Home and End SHALL go to the minimum and the maximum. The width SHALL be kept per browser in `localStorage['labos-agent-width']` (try/catch; the default is not stored; blocked storage gives 600) and SHALL be clamped to the window as it resizes. `LabosAgentRoot` SHALL write it on `<html>` as `--labos-agent-w`. The Feedback tab (the slot's other tab, `followAgentWidth`) SHALL wear the same width and edge; its Wider mode SHALL not. Below 960px the panel SHALL stay a full-screen sheet with no edge. Each commit (the end of a drag that changed the width, a key, a reset) SHALL send `agent-panel-resized` with `width`, `method` (`drag`, `keyboard` or `reset`) and `tab` (`agent` or `feedback`). A press on the edge that does not move it SHALL store nothing and send nothing, so a double-click sends one `reset` and no `drag`.

#### Scenario: Drag past the maximum at 1440px

- **GIVEN** a 1440px window with the agent open
- **WHEN** the member drags the edge to the left
- **THEN** the panel stops at 720px and the page keeps at least 480px

### Requirement: The picker has a heading

The context picker SHALL open with an "Add context" heading above its search field, from + and from `@` alike (LAB-3429 Decision 5). The picker dialog SHALL be named by the heading.

### Requirement: The history client reads the shared chat history

LAB-3457 (backend contract T1, T2, T3, C5). `getLabosAgentHistoryClient()` SHALL return the live client, or the mock when the agent mock is selected. `listThreads` SHALL call `GET /v1/labos-agent/threads?page&limit`, `getThread` `GET /v1/labos-agent/threads/:threadId`, `deleteThread` `DELETE /v1/labos-agent/threads/:threadId`, and `confirmDraft` `POST /v1/labos-agent/drafts/confirm` with `{ threadId, draftId, decision }` and, for `send` only, the trimmed `text`. Every failure SHALL be a `LabosAgentError`; `THREAD_NOT_FOUND`, `DRAFT_NOT_FOUND` and `DRAFT_CLOSED` (with `draftStatus` `sent` or `cancelled`) SHALL keep their codes. A T1 row with no `threadId` SHALL drop out, a row with no `source` SHALL be `ai-search`, and a row with no title SHALL read "Untitled chat". A T2 turn with no `kind` SHALL be an old AI search turn; a saved action card with an unknown status SHALL read as `expired` and a saved draft with an unknown status as `cancelled`, so neither shows its buttons.

The React Query hooks (`useLabosAgentThreads`, `useLabosAgentThread`, `useDeleteLabosAgentThread`, `useConfirmLabosAgentDraft`, keys `LabosAgentQueryKeys.THREADS` and `THREAD` with the member uid) SHALL ask only when the caller passes `enabled` (a member inside the gate). T1 SHALL ask a page of 20 rows at a time (`LABOS_AGENT_THREADS_PAGE_SIZE`), starting at page 1. With `loadAll` it SHALL load the next pages by itself up to 500 rows (`LABOS_AGENT_HISTORY_SEARCH_CAP`), and stop at a failed page. T2 SHALL not retry `THREAD_NOT_FOUND`. A delete SHALL drop the row from the cached list, also when T3 answers `THREAD_NOT_FOUND`. A C5 answer SHALL write the draft's new status (and the sent text) into the cached thread. The mock history SHALL hold one old AI search thread and save each finished mock C1 turn sent with `persist: true`.

#### Scenario: A deleted thread

- **GIVEN** a member inside the gate with thread `t-1` in the cached list
- **WHEN** the delete answers 404 `THREAD_NOT_FOUND`
- **THEN** `t-1` leaves the list and no error shows

### Requirement: Every agent chat is saved in the shared history

LAB-3457. Every C1 request from the panel and from AI Agent SHALL carry `persist: true` (except a chat about a candidate, LAB-3783), and `surface` (QA1): `page` from AI Agent, `panel` from the panel. With `page`, C1 asks for an @mention when an intro has no target (backend spec). A finished answer (`done` or `stalled`) SHALL record the thread it was saved in on its turn (`savedIn`), and the history list SHALL refetch; a stopped or failed turn has no `savedIn`. When C1 answers 404 `THREAD_NOT_FOUND` before the stream, the chat SHALL get a new thread id (`renewThread`), keep its turns and send the same message once more in the new thread; a second `THREAD_NOT_FOUND` SHALL show the turn's error.

The intro draft of a saved turn SHALL go to C5: Send posts `{ threadId, draftId, decision: 'send', text }` with the trimmed text, Cancel posts `{ threadId, draftId, decision: 'cancel' }` and closes the card whatever C5 answers. A C5 409 `DRAFT_CLOSED` SHALL show the card as it closed (`sent` or `cancelled`) with no Send and no failure event; `cancelled` SHALL never show as sent. C5's 403 and 404 SHALL show the API message, or the intro request texts when there is none, as with C3. A draft of a turn with no `savedIn` SHALL keep the C3 path (`POST /v1/intro-requests`).

#### Scenario: A deleted thread on the next message

- **GIVEN** a chat whose thread was deleted in another tab
- **WHEN** the member sends a message and C1 answers 404 `THREAD_NOT_FOUND`
- **THEN** the same message goes again in a new thread and the answer shows

### Requirement: A saved draft the backend does not know, and the C3 already-sent answer

LAB-3457. Cards show only on a `done` turn, so a stopped turn has no Send. When C5 answers 404 `DRAFT_NOT_FOUND` or `THREAD_NOT_FOUND` (the backend did not save the turn after all, or the thread was deleted; C5 checks the thread first), nothing was sent: the card SHALL send the draft once through C3, as an unsaved draft, with no error and no loop; a C3 failure then SHALL show the C3 message. When C3 answers 409 `DRAFT_CLOSED` `{ status: 'sent' }` (the same text went to that target from a saved card), the agent card and the intro dialog (`RequestIntroDialog`) SHALL show the request as received, with no failure event and no new submit event.

LAB-3457: when the permission check is down, C3 and C5 answer 503 and send nothing. The agent card SHALL show the API's message ("Intro requests are not available right now. Please try again."), or "The request could not be sent. Try again." when there is none, keep the text and Send, and not retry by itself; a press tries once more. The intro dialog SHALL do the same with its own error line. Other 5xx answers keep the plain message.

### Requirement: The corner on AI Agent

LAB-3457. On `/ai-search` and `/ai-search/<threadId>`, for a member with agent access (the only members who get the corner, and who get AI Agent there), the corner SHALL have no Agent tab, so no second agent opens in the panel; the Feedback tab SHALL stay. With the feedback button hidden, the corner SHALL show nothing there. Ctrl/⌘ J SHALL put focus in the page's composer (`labos-agent-page-focus`) instead of opening the panel. A panel still open from another page SHALL close on AI Agent; its chat stays in the store. Members outside the gate keep the feedback button, with no change.

### Requirement: One control for the open view

LAB-3467 (Vova, Nov 30 U3 and the Dec 1 stand-up; this replaces the Agent | Feedback tabs of #3752). When neither the agent panel nor the feedback drawer is open, the corner SHALL show both its Agent and its Feedback control (the Feedback control only when the member did not hide the feedback button). When one of them is open, only the control for that view SHALL show: the corner steps aside (S5-R1), the agent panel's header SHALL show its own "Agent" title (the AI mark and "Agent"), and the feedback drawer's header SHALL show its own title ("Give feedback"). Neither header SHALL show tabs or any control that switches to the other view; the member closes the open one and uses the corner. Ctrl/⌘ J with the drawer open SHALL close the drawer and open the agent on the current page, as the corner's Agent control does: a new dock session with `entryPoint` `shortcut` (one `agent-dock-opened`, then one `agent-dock-closed` when the panel closes). There SHALL be no `agent-slot-feedback-tab-clicked` or `agent-slot-agent-tab-clicked` event and no `feedback-drawer` entry point.

#### Scenario: Drawer closed

- **GIVEN** a member with agent access who did not hide the feedback button
- **WHEN** neither the agent nor the feedback drawer is open
- **THEN** the corner shows the Agent and the Feedback control

#### Scenario: Agent open

- **WHEN** the member opens the agent
- **THEN** the panel header says Agent and has no tabs
- **AND** no Feedback control shows

#### Scenario: Feedback open

- **WHEN** the member opens the feedback drawer
- **THEN** the drawer header says Give feedback and has no tabs
- **AND** no Agent control shows

### Requirement: The new chat

LAB-3473 (dock prototype: `AgentDock` greeting, `agentIntro`, `agentPrompts`, `AgentProfilePage` `PROFILE_PROMPTS`). With no turns the panel SHALL show "Hi <first name>, what can I do for you?" (the first word of the member's `name`; "Hi, what can I do for you?" with no name), a line, and labelled cards. Each card SHALL show its topic (glyph and "Profile" or "News", hidden from assistive tech) above its question; the card's name is the question.

- The line SHALL be "Tell me what you need from the PL Venture team and I’ll write the request. Nothing is sent or changed until you confirm." when `useIntroRequestEligibility().canRequest` is true (the prototype's portfolio founder), else "Tell me what to update. Nothing changes until you confirm." On a news story it SHALL stay "I read this story with you and can search LabOS news and the web.", on an intro "I can write a draft of your intro request. You check it and send it."
- The general cards SHALL be Profile ("Update my profile") and News ("What happened in the network this week?"). The Profile card SHALL show no example data (LAB-3501). A press SHALL put "Update my profile: " in the composer, focused with the caret at the end, and send nothing. Other cards SHALL send their question.
- On a member profile a Profile card "What is this member working on, and why would we talk?" SHALL come first (the page context has no name). A news story SHALL keep its three News cards ("Summarize this story", "Why does this matter?", "Which other teams work on this?"). An intro SHALL have no cards: its message is already in the composer.
- The prototype's Intro card (an intro with no target), Team card (an update from the team's site) and Forum card (a forum post draft), its profile-page "Draft a message asking <name> for 15 minutes", and "or draft" in the member line SHALL not show: v0 has no intro without a target, no reading of a pasted link, and no forum, message or job drafts.

#### Scenario: A member who cannot request intros opens the agent on Home

- **WHEN** Maya, who cannot request intros, opens the agent on Home
- **THEN** the panel says "Hi Maya, what can I do for you?" and "Tell me what to update. Nothing changes until you confirm."
- **AND** the cards are Profile "Update my profile" and News "What happened in the network this week?", with no intro card
