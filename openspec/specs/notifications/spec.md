# notifications Specification

> Seeded on 2026-12-30 (LAB-3834) for notifications that are marked as read without a click only; correct me.

## Purpose

A signed-in member gets notifications in the bell and on Recent Updates. Some of them are marked as read by themselves, when the member is where the notification leads.

## Requirements

### Requirement: Automatic marks go in one request

When a signed-in member opens a page, the app SHALL mark as read every unread notification that links to that page. On Home it SHALL also mark unread product news (`NEW_FEATURE`). When a news story opens, it SHALL mark the comment notifications about that story. All these marks SHALL go through one sender (`markListAsRead`), which calls `POST /v1/push-notifications/read` with `{ uids }`.

One page load SHALL send one request with each id once. The sender SHALL wait for the unread links and for the loaded rows. More than 200 ids SHALL go in parts of 200, one after another. A notification that arrives while its page is open SHALL be marked at once; for an IRL gathering the query of the link counts as part of the page, compared after decoding, so a place such as "New York" or "São Paulo" matches however the link writes it. A notification that the member clicks SHALL keep its own request (`PATCH /v1/push-notifications/<id>/read`).

#### Scenario: Member with many unread notifications about Home

- **GIVEN** a member with 45 unread notifications that link to Home
- **WHEN** the member opens Home
- **THEN** the app sends one request with 45 ids
- **AND** the bell shows them as read

### Requirement: What was not saved stays unread

The rows SHALL show as read at once. The answer lists the ids that are read now. An id that it leaves out, or whose request failed, SHALL go back to unread. The app SHALL NOT send that id again until the next page load, or until the same notification arrives again. After a failed part, the app SHALL NOT send the parts that follow. When the member marks all as read, here or in another tab, a save that fails afterwards SHALL NOT bring those rows back as unread.

#### Scenario: Refused request

- **GIVEN** a member with unread notifications that link to Home
- **WHEN** the member opens Home and the request fails
- **THEN** the notifications are unread in the bell again
- **AND** the app sends nothing more for them on this page load

#### Scenario: API without the list route

- **GIVEN** an API that answers 404 to `POST /v1/push-notifications/read`
- **WHEN** a member with 45 unread notifications about Home opens Home
- **THEN** the app marks 8 of them with single requests, under the limit of 10 a second
- **AND** the other 37 stay unread until the next page load

### Requirement: Read and search on Recent Updates cover every update

On `/recent-updates`, the Read tab and the search (in any tab) SHALL ask the API (`GET /v1/push-notifications` with `readOnly`, `unreadOnly` and `search`) and SHALL show matches from all updates of the member, more of them on scroll (LAB-3838). "Nothing read yet" and "No results" SHALL show only after the API's answer; until then the list shows its loader, or the rows of the last search text. A failed request SHALL say "Updates did not load" with "Try again". When the next page fails, on any tab, this SHALL show under the rows. The search text is at most 200 characters. The search event SHALL send the number of all matches, once per text. After a press on an unread update and after "Mark all as read", here or in another tab, these lists SHALL load again, so that the next page skips no row; until the answer the Read tab SHALL show the read updates it has, or the loader.

An API whose answer has no `applied` can't filter. With it, the page SHALL filter the updates it has loaded and send no filtered request.

#### Scenario: Read updates behind many unread ones

- **GIVEN** a member with 12 unread and 25 read updates
- **WHEN** they open the Read tab
- **THEN** the read updates show, newest first

#### Scenario: Search for an old update

- **GIVEN** an update that is not on the loaded pages
- **WHEN** the member searches for a word of its title
- **THEN** the update shows

### Requirement: Older updates in the bell panel and on a press

The bell holds the newest 50 updates, unread ones first. When the API has more and the bell has fewer than 20 read ones, the panel's Read tab SHALL ask the API for read updates (`readOnly`) and SHALL show them after its own (LAB-3838). "Nothing read yet" SHALL show only when the API has none. With an API that can't filter, the panel SHALL show its own updates only.

A press on an unread update SHALL mark it as read, also when it is not among the bell's 50. If it was not saved, the row and the count SHALL go back to unread, and the next press SHALL try again.

#### Scenario: Read updates behind 50 unread ones

- **GIVEN** a member with 50 unread and 3 read updates
- **WHEN** they open Read in the bell panel
- **THEN** the 3 read updates show

#### Scenario: Press on an old search result

- **GIVEN** an unread update that is not among the newest 50, found by search
- **WHEN** the member presses it
- **THEN** it is saved as read, once, and the unread count goes down by one
