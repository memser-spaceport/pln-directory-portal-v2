## MODIFIED Requirements

### Requirement: Quick-filter pills

A row of pills SHALL sit under the toolbar: All, Founders, Investors, Researchers, PL Staff, New this month. One pill at most is pressed. Each pill except All SHALL show its count: the `total` of `/v1/members-search` for that pill's params, with the viewer's token. Each pill SHALL set these params:

| Pill           | Params                                          |
| -------------- | ----------------------------------------------- |
| All            | none of the pill params                         |
| Founders       | `collection=founders`                           |
| Investors      | `collection=investors`                          |
| Researchers    | `collection=researchers`                        |
| PL Staff       | `collection=plStaff`                            |
| New this month | `isRecent=true` (members created in the last 30 days) |

The API owns who is in each `collection`. Choosing a pill SHALL first clear every pill param — `collection`, `roles`, `isInvestor`, `investorType`, `minTypicalCheckSize`, `maxTypicalCheckSize`, `investmentFocus`, `isRecent` — then set its own. The investor details and `roles` are cleared because a rail filter of those kinds must not stay on under a group. `search`, sort, view type and the other rail filters SHALL stay. Pressing the pressed pill SHALL return to All. A Founders, Investors, Researchers or PL Staff pill and its card SHALL not show when that group's count is 0. They SHALL stay shown while the count is unknown. The pressed pill SHALL follow the params: a pill is pressed when the pill params are exactly its own; All is pressed when none is set; when some are set but match no pill, no pill is pressed. A rail Roles filter SHALL press no pill. The pills and cards SHALL not show until the page's filters have been read from the URL, so they never show a state the list does not have. New this month SHALL show only when its count is 10 or more, and SHALL stay hidden while its count is unknown (loading or failed), so it never flashes in and out. With it hidden, an `isRecent=true` link still filters the list, but no pill is pressed and no header shows, as for params that match no pill.

#### Scenario: Investors then search

- **GIVEN** a viewer on `/members` with nothing filtered
- **WHEN** they press Investors and type a name in the search
- **THEN** the URL has `collection=investors&search=<name>` and Investors stays pressed

#### Scenario: Switching pills

- **GIVEN** `/members?collection=founders&search=ada` with Founders pressed
- **WHEN** the viewer presses New this month
- **THEN** the URL has `search=ada&isRecent=true` and no `collection`

#### Scenario: A rail filter that matches no pill

- **GIVEN** the viewer checks only the CTO role in the rail
- **WHEN** the pills render
- **THEN** no pill is pressed

#### Scenario: Opening a filtered link

- **GIVEN** a viewer opens `/members?collection=investors` after visiting `/members` with nothing filtered
- **WHEN** the page loads
- **THEN** All and the cards never show; the pills appear with Investors pressed

#### Scenario: Empty group

- **GIVEN** `collection=researchers` matches no listed member
- **WHEN** an admin opens `/members`
- **THEN** the Researchers pill and card do not show, and the other groups that have members do

#### Scenario: Few new members

- **GIVEN** fewer than 10 members joined in the last 30 days
- **WHEN** an admin opens `/members?isRecent=true`
- **THEN** the list shows those members, the New this month pill does not show, no pill is pressed and no header shows

#### Scenario: Clear All

- **GIVEN** a pill is pressed
- **WHEN** the viewer presses Clear All in the rail
- **THEN** the pill params leave the URL and All is pressed

### Requirement: Collection cards at rest

When no list filter and no search is set (sort, view type and other URL params such as `utm_*` do not count), the page SHALL show four cards above the list, in this order: Founders ("People with a current founder role"), Investors ("Members with an investor profile"), Researchers ("Researchers, scientists, professors, and members of research teams") and PL Staff ("People on the Protocol Labs team"). A card whose count is 0 SHALL not show. Each card SHALL have an abstract art cover with a frosted panel holding its title, count and description, a "See all" button, and the first 3 members from `/v1/members-search` with the pill's params, `limit=3` and the list's sort (`sort=priority:asc` when the URL has none), in the API's order, with the viewer's token, each with avatar, name and "Team · Role", linking to `/members/<uid>`. "See all" and a press anywhere on the card outside a member link SHALL apply that card's pill. While a card's preview has not arrived, placeholders SHALL hold the count and the three rows, each row a circle and two lines in the row's own size. If the preview fails, the count and the rows SHALL stay empty; the title, description and See all stay. On phones the cards SHALL show the cover only. Any filter, search or pill SHALL hide the cards. An "All members N" heading (N = the list total) SHALL sit between the cards and the list, at rest only.

#### Scenario: See all

- **GIVEN** the viewer at rest on `/members`
- **WHEN** they press See all on the Researchers card
- **THEN** the Researchers pill is pressed and the cards go

#### Scenario: Preview still loading

- **GIVEN** the viewer at rest on `/members`
- **WHEN** a card's preview has not arrived
- **THEN** that card shows its title, description and See all, and placeholders for the count and the three rows

### Requirement: Collection header for a chosen pill

When Founders, Investors, Researchers, PL Staff or New this month is pressed, the page SHALL show that collection's header above the list in place of the cards: its title and one-line description (the card's own; New this month: "Who joined in the last 30 days"), then a stats strip "N members | N teams | N office hours held | N projects" from `GET /v1/members-search/stats` with the pill's own params only (as the pill counts, not the search or other rail filters), with the viewer's token. A zero figure SHALL be left out; a figure of 1 SHALL use the singular. The title and description SHALL show at once, with placeholders for the figures while they load; if the stats fail, the strip SHALL not show and the title and description stay. There are no breakdown lists. With no pill pressed, or params that match no pill, there is no header. On phones the figures SHALL sit in a two-up grid of tiles; from 640px in one row.

#### Scenario: Investors header

- **GIVEN** a viewer on `/members`
- **WHEN** they press Investors and then search for "ada"
- **THEN** the header reads "Investors", "Members with an investor profile" and the investor collection's totals, unchanged by the search

#### Scenario: Stats unavailable

- **GIVEN** `/v1/members-search/stats` answers with an error
- **WHEN** the viewer presses Founders
- **THEN** the header shows "Founders" and its description without figures

### Requirement: Members collections are for directory admins

The pills, the collection cards, the "All members N" heading and the collection header SHALL show only to viewers with the `directory.admin.full` permission (`currentUser.rbac.effectivePermissions`), in every environment, while the groups roll out. Other viewers SHALL see the page as it was before the groups: the title search (with its own permission) and the sort stay, and no pill count, card preview or stats request SHALL be made for them. An `isRecent=true` link SHALL still filter the list for every viewer.

#### Scenario: Viewer without admin access

- **GIVEN** a signed-in viewer without `directory.admin.full`
- **WHEN** they open `/members`
- **THEN** no pills, cards, "All members" heading or collection header show, and no preview or stats request is sent
