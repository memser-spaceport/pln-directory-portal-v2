# ai-search Specification

## Purpose
The AI Agent page at `/ai-search` (formerly named AI Search, then AI agent chat), where a member starts a chat, the prompts it suggests, and the AI Agent entries in the header search.

## Requirements

### Requirement: The product is named AI Agent wherever a member reads it
Every text a member reads or hears for this product (visible text, placeholders, aria-labels, the page title and description) SHALL call it "AI Agent", and "AI Agents" in the plural (Vova's release decision of 2026-11-30, which replaced the interim name "AI agent chat"). The name AI Search SHALL appear only in past changelog entries (Version 4.6.3 and older), and "AI agent chat" nowhere. The icon is not part of this rename: the AI Agent icon has no asset yet, so the AI Search icon stays. The route `/ai-search`, the `/husky` redirects, the `/v1/husky` API, code identifiers and PostHog event names SHALL keep their names (LAB-3430).

#### Scenario: The page and the navbar
- **WHEN** a member opens `/ai-search`
- **THEN** the browser tab reads "AI Agent | Protocol Labs Directory" and the sidebar is titled "AI Agent"
- **AND** the new-chat headline reads "Explore Protocol Labs with AI Agent"
- **AND** the navbar button is announced as "Open AI Agent"

#### Scenario: The header search
- **GIVEN** a member typed "filecoin" in the header search
- **WHEN** the search shows its AI row
- **THEN** the row reads `Ask AI Agent about “filecoin”`, and with nothing typed it reads "Ask AI Agent a question"
- **AND** the field placeholder reads "Search or ask AI Agent a question"
- **AND** the recent chats are listed under "Recent AI Agent chats"

#### Scenario: A search with no results
- **WHEN** a header search finds nothing
- **THEN** the member is offered "Ask AI Agent instead"

### Requirement: Try asking prompts come from the top news stories
The AI Agent new-chat page SHALL show a "Try asking" block with up to 4 prompts built from the 20 newest stories in the news feed. The Top Stories picks among them SHALL come first, in editorial order, then the newest stories; a Top Stories pick older than those 20 is not offered. Each story SHALL appear once, as a question that names its team and its title. The prompts SHALL follow the news feed when the top news changes.

#### Scenario: Top stories become prompts
- **GIVEN** the news feed has Top Stories picks and other stories
- **WHEN** a member opens the AI Agent new-chat page
- **THEN** the "Try asking" block shows up to 4 prompts
- **AND** the Top Stories picks come first, in editorial order, then the newest stories

#### Scenario: Prompt text names the story
- **GIVEN** a story "Saturn Grid ships v2" from the team Saturn Grid
- **WHEN** the block shows a prompt for it
- **THEN** the prompt reads `What is the news from Saturn Grid: "Saturn Grid ships v2"?`

### Requirement: A picked prompt starts an AI Agent query
When a member picks a "Try asking" prompt, AI Agent SHALL ask that prompt as a new question, the same as a typed question. At the signed-out daily limit, the page SHALL refuse the prompt and show the limit notice.

#### Scenario: Member picks a prompt
- **GIVEN** the "Try asking" block shows a prompt about a news story
- **WHEN** the member selects the prompt
- **THEN** AI Agent starts a query with the prompt text

#### Scenario: Signed-out visitor at the daily limit
- **GIVEN** a signed-out visitor at the daily chat limit
- **WHEN** the visitor selects a prompt
- **THEN** no query starts
- **AND** the limit notice shows

### Requirement: No news hides the block
When the news feed has no stories, or the news request fails, the AI Agent new-chat page SHALL hide the "Try asking" block and keep the headline, the scope line and the field.

#### Scenario: No news
- **GIVEN** the news feed returns no stories, or the request fails
- **WHEN** a member opens the AI Agent new-chat page
- **THEN** the "Try asking" block is not shown
- **AND** the field is still shown

### Requirement: Answer sources show directory and web sources in labeled groups
The sources list of an AI Agent answer SHALL show directory sources under a "Directory" label and web sources under a "Web" label, on the AI Agent page and in the header search dialog. A source is a web source when it has no directory page and its type is `web` or `external`. A list with one kind of source SHALL show only that group. Each source SHALL open its page in a new tab. An older answer with plain source URLs and no source refs SHALL show its sources without group labels.

#### Scenario: An answer with both kinds of source
- **GIVEN** an answer with a team source and a web source
- **WHEN** the member opens the sources list
- **THEN** the list shows a "Directory" group with the team
- **AND** a "Web" group with the web page

#### Scenario: An answer from directory data only
- **GIVEN** an answer whose sources are all directory pages
- **WHEN** the member opens the sources list
- **THEN** the list shows no "Web" group

#### Scenario: A web source opens in a new tab
- **WHEN** the member selects a web source
- **THEN** its page opens in a new tab

### Requirement: Web source use is measured
When an answer that streamed in the open view finishes with one or more web sources, the app SHALL send the PostHog event `unified-search-ai-web-sources-shown` once for that answer, with the counts `webSources` and `directorySources` and the `entryPoint`. When a member selects a web source, the app SHALL send `unified-search-ai-web-source-clicked` with the `link` (without its query string or fragment) and the `entryPoint`.

#### Scenario: An answer with web sources finishes
- **GIVEN** an answer that cites two web pages and one team
- **WHEN** the answer finishes
- **THEN** `unified-search-ai-web-sources-shown` is sent once with `webSources` 2 and `directorySources` 1

#### Scenario: A member selects a web source
- **WHEN** the member selects a web source on the AI Agent page
- **THEN** `unified-search-ai-web-source-clicked` is sent with its link and the entry point `ai-search-page`

#### Scenario: The web source click event sends no query string
- **GIVEN** a web source `https://news.example/seed?utm_source=x#top`
- **WHEN** the member selects it
- **THEN** `unified-search-ai-web-source-clicked` is sent with `link` `https://news.example/seed`

#### Scenario: A saved thread opens
- **GIVEN** a saved thread whose answers have web sources
- **WHEN** a member opens it
- **THEN** no `unified-search-ai-web-sources-shown` event is sent for those answers

### Requirement: A thread handed over by the agent asks its questions

LAB-3457: the agent no longer hands chats over this way; "AI Agent" now opens the same thread (see `labos-agent`), and a member inside the gate opens `/ai-search/<threadId>` on the agent. The reader below stays for today's page until a cleanup removes it.

When the LabOS agent hands a chat over ("AI Agent", see `labos-agent`), it saves the thread and leaves its questions in `localStorage['ai-search-pending-questions:<threadId>']` (`AI_SEARCH_PENDING_QUESTIONS_KEY_PREFIX`). On `/ai-search/<threadId>`, the member's own thread (`isOwnThread`) SHALL read the entry once and remove it (`takePendingQuestions`), then ask the questions one at a time on that thread: each one after the answer before it has finished or failed. It SHALL not create the thread or its title again. A broken entry SHALL ask nothing. Someone else's thread SHALL not read the entry. The questions go through the normal ask flow, so each answer is saved to the thread. Each one SHALL be sent with the submit type `agent-handoff` (the `ai-query-submitted` `submitType` and the AI response `mode`), not `user-input`, and SHALL not count toward the MCP search hint (`countAiSearch`), so AI search metrics keep the agent's questions apart from typed ones. A Stop SHALL drop the questions still waiting.

#### Scenario: Two questions from the agent
- **GIVEN** the entry for thread `t` holds 2 questions
- **WHEN** the member's own `/ai-search/t` opens
- **THEN** the first question is asked on thread `t`, and the second is asked once the first answer has finished

#### Scenario: Stop during the first answer
- **GIVEN** the entry for thread `t` holds 2 questions and the first answer is streaming
- **WHEN** the member presses Stop
- **THEN** the second question is not asked


### Requirement: AI Agent runs on the agent for members inside the gate

LAB-3457 (prototype `prototypes/entries/ai-search-page`, develop a68f8a668). `/ai-search` SHALL show `AgentChat` to a signed-in member who passes the agent gate (`useLabosAgentAccessState()` is `on`), and today's page (`ChatContainer`) to everyone else: signed out (without asking the gate), outside the gate, or with `localStorage['labos-agent'] = 'off'`. While the gate has not answered for a signed-in member, the page SHALL show neither, so today's page never reads a handed-over question (`localStorage.input`) and sends it to AI search.

`AgentChat` SHALL send every message to C1 (`POST /v1/labos-agent/chat`) through `useLabosAgentChat` with its own store key (`ai-search:<threadId>`, `labosAgentPageChatKey`) and thread id, and SHALL never call `/v1/husky/chat/contextual-tools`. Each answer SHALL be the panel's `LabosAgentTurn` (steps and the "Worked for Ns · N steps" toggle, sources, follow-ups, action cards, intro draft cards, errors with Retry (the daily limit has none, LAB-3358), Stopped) under the question, in the page's reading column. The composer SHALL be `AgentChatComposer`: the panel's composer logic (`useLabosAgentComposer`), picker (`LabosAgentMentionPicker`) and chips (`LabosAgentMentionChip`) in the page's `ChatComposer`, with the chips inside the field above the text (`leading`). The field SHALL hold at most 2000 characters, SHALL become Stop while an answer streams, and SHALL have the placeholder "Ask, request an intro, or type @". `@` SHALL open the picker as in the panel; Esc SHALL close it. A question in `localStorage.input` SHALL be sent once and removed.

The new chat SHALL keep the headline, "Explore Protocol Labs with AI Agent" as on today's page, SHALL say "Ask about the network, or make a request." under it, and SHALL show one list with no heading, as wide as the field: up to 3 of `labosAgentRequestPrompts` (an intro request when `useIntroRequestEligibility().canRequest`, a team update when the member leads a team, a profile update). It SHALL show no "Try asking" block and SHALL not read the news prompts (LAB-3492); with no request prompt it SHALL show no list. A picked intro or team prompt SHALL send at once. The picked "Update my profile" prompt SHALL focus the composer and fill "Update my profile: " without sending (LAB-3501). The title bar's new chat (`new-chat` event) SHALL stop the open answer and start a new thread.

#### Scenario: A member inside the gate asks a question
- **GIVEN** a member inside the agent gate on `/ai-search`
- **WHEN** they send "Which teams work on decentralized storage?"
- **THEN** C1 gets the message with the page's thread id, the answer shows its steps, sources and follow-ups, and no request goes to `/v1/husky/chat/contextual-tools`

#### Scenario: The new chat lists only the request prompts
- **GIVEN** a member inside the agent gate who can't request intros and leads no team
- **WHEN** they open a new chat on `/ai-search`
- **THEN** under the field they see "Update my profile" with no heading above it, and no "Try asking" block

#### Scenario: A member outside the gate
- **GIVEN** a signed-in member for whom `GET /v1/labos-agent/access` is `{ enabled: false }`
- **WHEN** they open `/ai-search`
- **THEN** they see today's page with today's placeholder

### Requirement: A saved chat opens on the agent for members inside the gate

LAB-3457. On `/ai-search/<threadId>` a signed-in member inside the agent gate SHALL get `AgentChat` with that thread when it is their own (AI search has it under their account, `isOwner`) or AI search does not have it (an agent thread): it SHALL read the thread with T2 (`GET /v1/labos-agent/threads/:threadId`) and show its turns finished, old AI search turns as saved answers (content, sources, follow-ups and the directory results: T2 `actions` in `DirectoryResultCards`, "Results from the directory", under the answer, as AI search draws them today; no steps, no agent cards) and agent turns with their steps ("Worked · N steps", no duration) and cards. Finished cards (`done`, `cancelled`, `failed`, `expired`; drafts `sent`, `cancelled`) SHALL show their result with no buttons; open cards (a proposal `open` before `expiresAt`, a draft `open`) SHALL keep their buttons, and an open draft SHALL send with C5 in that thread. The title bar SHALL show the thread title. The next message SHALL go to C1 with the same `threadId`. A handed-over question (`localStorage.input`) SHALL stay for the new chat. A 404 `THREAD_NOT_FOUND` SHALL show the 404 page, also when AI search still returns the thread (a chat the member deleted: AI search does not filter soft-deleted threads); another failure SHALL say "This chat could not be loaded." with "Try again". A chat already in the store from this page visit SHALL show as it is, with no T2 read.

Inside the gate, an AI search thread that is not under the member's account SHALL show today's thread page, as today, with no T2 read: another member's shared link ("Shared by <name>", a follow-up makes the member's own copy) and a chat the member started as a guest (matched by the `guestId` cookie). Signed out, the route SHALL stay as today (the 404 page when AI search has no such thread). Signed in outside the gate, it SHALL show today's thread page, or the 404 page when AI search has no such thread. Nothing SHALL show for a signed-in member until the gate answers.

#### Scenario: An old AI search thread continues on the agent
- **GIVEN** a member inside the gate and an old AI search thread `t-1`
- **WHEN** they open `/ai-search/t-1` and press a follow-up
- **THEN** the saved answer shows, and C1 gets the follow-up with `threadId` `t-1` and `persist: true`

### Requirement: The History rail is the shared history for members inside the gate

LAB-3457. For a signed-in member inside the agent gate, the History rail SHALL list T1 (`GET /v1/labos-agent/threads`): old AI search chats and agent chats in one list, newest first, 20 rows a page, with "Load more chats" while rows are left (a row that moved to a later page shows once). It SHALL not read `/v1/husky/threads`. The date groups SHALL work on the loaded rows. While the search box has text, the rail SHALL load the remaining T1 pages by itself, up to 500 rows, with no Load more press, and stop at a failed page, so search covers the member's chats as AI search's own list does today; search SHALL work on the loaded rows. Delete SHALL go to T3 (`DELETE /v1/labos-agent/threads/:threadId`): the row leaves at once (also on 404), the list reads its pages again, the open chat leaves for a new chat, and a failure keeps the row with the failure toast. A chat on `/ai-search` (no id in the URL) SHALL announce its saved thread (`refresh-husky-history` with `openThreadId`), so its row is marked open, and its title bar SHALL offer Delete once the chat is saved. While the gate has not answered, the rail SHALL show its skeleton and read neither list. Signed out and outside the gate, the rail SHALL stay as today.

#### Scenario: Old and new chats in one rail
- **GIVEN** a member inside the gate with an old AI search chat and an agent chat
- **WHEN** they open `/ai-search`
- **THEN** History lists both, and opening the old one shows it on the agent

### Requirement: Back to search shows only on a chat that started in search

LAB-3493. The title bar (`ChatTitleBar`, shared by AI agent chat and today's page) SHALL show "Back to search" only when the page URL carries `from=search`. The header search SHALL open every AI Search URL with it (`openAiSearch`: a new chat or a question, a Recent chat at `/ai-search/<threadId>`, All chats with `history=open`); opening History from All chats SHALL drop only `history=open` and keep `from=search`. Every other way in SHALL carry no flag, so the button SHALL not show: the navbar, a typed or shared URL with no flag, the agent drawer's hand-off to the full page (`fullPageUrl`), and, after arriving from search, New chat (the title bar's + or the rail's) and a chat opened from History, because each is no longer the chat search opened. A reload SHALL keep the button, because the URL keeps the flag. "Back to search" SHALL still go back to the saved page and term (`ai-search-return` in sessionStorage), or to the homepage with an empty search when there is none. The flagged search dialog's "Continue in AI Search" link (`AnswerView`) SHALL carry no flag, because that dialog keeps no return page and does not reopen.

Without the button, the open chat's bar SHALL start with History (below 960px) or the title, with no divider. The new-chat bar SHALL then hold only History, so it SHALL show below 960px only, with History at the start, and SHALL take no room from 960px. With the button, the new-chat bar SHALL show on every width, with Back to search first and History at the far end below 960px.

#### Scenario: A question from the header search
- **GIVEN** a member on `/teams` who typed "filecoin" in the header search
- **WHEN** they press "Chat with AI Search about “filecoin”"
- **THEN** `/ai-search?from=search` opens with "Back to search", which goes back to `/teams` with "filecoin" in the search

#### Scenario: A chat opened from the agent drawer
- **GIVEN** a chat in the agent drawer
- **WHEN** the member opens it on the full page
- **THEN** `/ai-search/<threadId>` opens with no "Back to search" and no divider in the title bar

#### Scenario: New chat after arriving from search
- **GIVEN** a chat opened from the header search, showing "Back to search"
- **WHEN** the member presses New chat
- **THEN** the new chat on `/ai-search` shows no "Back to search"

### Requirement: Thread pages are not indexed

LAB-3457. `/ai-search/<threadId>` SHALL send `robots: { index: false, follow: false }`: it is a member's own chat or a guest's shared link. Its title and share image SHALL stay the layout's ("AI Agent | Protocol Labs Directory", LAB-3430). `/ai-search` itself SHALL stay indexable.

### Requirement: The chat composer clears the phone bottom bar

LAB-3457. Below 960px the fixed chat composer of `/ai-search` and `/ai-search/<threadId>` (today's page and AI Agent share `Chat.module.scss`) SHALL sit above the fixed bottom bar (`MobileBottomNav`), so it is usable on a short chat that cannot scroll. The bar SHALL publish the room it takes as `--mobile-bottom-nav-offset` on `<html>`: its height while it shows, `0px` while it hides on scroll, on a bare route and from 960px. The composer SHALL sit at `max(offset, env(safe-area-inset-bottom))`, and the chat SHALL leave that room under its last message. The pinned composer SHALL publish its height as `--pinned-composer-height` and carry `data-pinned-composer`; below 960px the floating corner (the agent corner and the feedback button) SHALL sit 16px above it, so it covers neither Send nor the bar. From 960px the corner keeps its place beside the composer.

### Requirement: Answers draw inline code inline and fenced code as a code block

LAB-3476. Every answer renderer (`Markdown`: the agent turn in the panel and in AI Agent, today's AI search answer, the AI search dialog; and the legacy `HuskyChatAnswer`) SHALL take its code overrides from `huskyCodeOverrides`. Inline code (`` `pandeyanujk` ``) SHALL stay a `<code>` inside its sentence, with no header and no Copy Code. A fenced or indented block SHALL be one `HuskyCodeBlock` (language header, Copy Code), not nested in a second `<pre>`. "Copied!" SHALL stay on one line (`white-space: nowrap`); in a code block it SHALL line up with the end of the header, so it stays inside a narrow column.

#### Scenario: A handle in a list
- **GIVEN** an answer with "- GitHub: `pandeyanujk`"
- **WHEN** it renders in the agent panel
- **THEN** "pandeyanujk" is inline code in the list item, and there is no "bash" code block

#### Scenario: Copy a fenced block in the agent panel
- **GIVEN** an answer with a fenced block
- **WHEN** the member presses Copy Code
- **THEN** the block's text is copied and "Copied!" shows on one line, right-aligned to the header
