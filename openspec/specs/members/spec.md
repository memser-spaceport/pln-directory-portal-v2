# members Specification

## Purpose

Describes how a member finds people on the Members list (`/members`): the search by the page title, the quick-filter pills, and the collection cards shown above the list when nothing is filtered.

## Requirements

### Requirement: Search sits by the page title

The Members list SHALL have one search field, named "Search members", next to "Members (N)", for viewers with the `member.search.read` permission; others SHALL see no search field. It SHALL write the `search` param (member and team names) after a 700 ms pause in typing, show the param's value when the page opens, and empty when Clear All runs. From 1024px it SHALL sit in the toolbar; below 1024px it SHALL sit under the "Members (N)" header. The filter rail SHALL NOT have a search field. The toolbar SHALL NOT have the old `searchBy` field.

#### Scenario: Search narrows the list

- **GIVEN** a viewer with `member.search.read` on `/members`
- **WHEN** they type "mira" in the search by the title
- **THEN** the URL gets `search=mira` and the list shows the members whose name or team matches

#### Scenario: No permission

- **GIVEN** a viewer without `member.search.read`
- **WHEN** they open `/members`
- **THEN** no search field shows, on desktop or mobile, and the rail has none either

### Requirement: Quick-filter pills

A row of pills SHALL sit under the toolbar: All, Founders, Investors, Researchers, New this month. One pill at most is pressed. Each pill except All SHALL show its count: the `total` of `/v1/members-search` for that pill's params, with the viewer's token. Each pill SHALL set existing list params:

| Pill           | Params                                                                                                               |
| -------------- | -------------------------------------------------------------------------------------------------------------------- |
| All            | none of the pill params                                                                                              |
| Founders       | `roles` = the top 50 roles that match "founder" (`/v1/members/autocomplete/roles?q=founder&limit=50`), pipe-joined   |
| Investors      | `isInvestor=true`                                                                                                    |
| Researchers    | `roles` = the top 50 roles that match "research" (`/v1/members/autocomplete/roles?q=research&limit=50`), pipe-joined |
| New this month | `isRecent=true` (members created in the last 30 days)                                                                |

Choosing a pill SHALL first clear every pill param — `roles`, `isInvestor`, `investorType`, `minTypicalCheckSize`, `maxTypicalCheckSize`, `investmentFocus`, `isRecent` — then set its own. The investor details are cleared because they only filter investor profiles and `investorType` turns `isInvestor` on. `search`, sort, view type and the other rail filters SHALL stay. Pressing the pressed pill SHALL return to All. Founders and Researchers SHALL be disabled until their roles load; if their roles fail to load or match none, that pill and its card SHALL not show. The pressed pill SHALL follow the params: a pill is pressed when the set pill params are exactly its own (roles compared as a set, in any order); All is pressed when none is set; when some are set but match no pill, no pill is pressed. The rail's Roles checkboxes SHALL show the Founders or Researchers roles as checked. The pills and cards SHALL not show until the page's filters have been read from the URL, so they never show a state the list does not have. New this month SHALL show only when its count is 10 or more, and SHALL stay hidden while its count is unknown (loading or failed), so it never flashes in and out. With it hidden, an `isRecent=true` link still filters the list, but no pill is pressed and no header shows, as for params that match no pill.

#### Scenario: Investors then search

- **GIVEN** a viewer on `/members` with nothing filtered
- **WHEN** they press Investors and type a name in the search
- **THEN** the URL has `isInvestor=true&search=<name>` and Investors stays pressed

#### Scenario: Switching pills

- **GIVEN** `/members?roles=Founder|Co-Founder&search=ada` with Founders pressed
- **WHEN** the viewer presses New this month
- **THEN** the URL has `search=ada&isRecent=true` and no `roles`

#### Scenario: A rail filter that matches no pill

- **GIVEN** the viewer checks only the CTO role in the rail
- **WHEN** the pills render
- **THEN** no pill is pressed

#### Scenario: Opening a filtered link

- **GIVEN** a viewer opens `/members?isInvestor=true` after visiting `/members` with nothing filtered
- **WHEN** the page loads
- **THEN** All and the cards never show; the pills appear with Investors pressed

#### Scenario: Few new members

- **GIVEN** fewer than 10 members joined in the last 30 days
- **WHEN** an admin opens `/members?isRecent=true`
- **THEN** the list shows those members, the New this month pill does not show, no pill is pressed and no header shows

#### Scenario: Clear All

- **GIVEN** a pill is pressed
- **WHEN** the viewer presses Clear All in the rail
- **THEN** the pill params leave the URL and All is pressed

### Requirement: Collection cards at rest

When no list filter and no search is set (sort, view type and other URL params such as `utm_*` do not count), the page SHALL show three cards above the list: Founders ("Anyone with founder in their role"), Investors ("Members with an investor profile") and Researchers ("Anyone with research in their role"). Each card SHALL have an abstract art cover with a frosted panel holding its title, count and description, a "See all" button, and the first 3 members from `/v1/members-search` with the pill's params, `limit=3` and the list's sort (`sort=priority:asc` when the URL has none), in the API's order, with the viewer's token, each with avatar, name and "Team · Role", linking to `/members/<uid>`. "See all" and a press anywhere on the card outside a member link SHALL apply that card's pill. While a card's preview has not arrived, placeholders SHALL hold the count and the three rows, each row a circle and two lines in the row's own size. If the preview fails, the count and the rows SHALL stay empty; the title, description and See all stay. On phones the cards SHALL show the cover only. Any filter, search or pill SHALL hide the cards. An "All members N" heading (N = the list total) SHALL sit between the cards and the list, at rest only.

#### Scenario: See all

- **GIVEN** the viewer at rest on `/members`
- **WHEN** they press See all on the Researchers card
- **THEN** the Researchers pill is pressed and the cards go

#### Scenario: Preview still loading

- **GIVEN** the viewer at rest on `/members`
- **WHEN** a card's preview has not arrived
- **THEN** that card shows its title, description and See all, and placeholders for the count and the three rows

### Requirement: Collection header for a chosen pill

When Founders, Investors, Researchers or New this month is pressed, the page SHALL show that collection's header above the list in place of the cards: its title and one-line description (the card's own; New this month: "Who joined in the last 30 days"), then a stats strip "N members | N teams | N office hours held | N projects" from `GET /v1/members-search/stats` with the pill's own params only (as the pill counts, not the search or other rail filters), with the viewer's token. A zero figure SHALL be left out; a figure of 1 SHALL use the singular. The title and description SHALL show at once, with placeholders for the figures while they load; if the stats fail, the strip SHALL not show and the title and description stay. There are no breakdown lists. With no pill pressed, or params that match no pill, there is no header. On phones the figures SHALL sit in a two-up grid of tiles; from 640px in one row.

#### Scenario: Investors header

- **GIVEN** a viewer on `/members`
- **WHEN** they press Investors and then search for "ada"
- **THEN** the header reads "Investors", "Members with an investor profile" and the investor collection's totals, unchanged by the search

#### Scenario: Stats unavailable

- **GIVEN** `/v1/members-search/stats` answers with an error
- **WHEN** the viewer presses Founders
- **THEN** the header shows "Founders" and its description without figures

### Requirement: Default order by team priority

The sort dropdown (toolbar from 1024px, mobile Filters bar below) SHALL offer Default, A-Z (Ascending) and Z-A (Descending), in that order. With no `sort` param (or `sort=Name,default`) the list SHALL be in Default order and Default SHALL show as selected. Default orders members by the priority of their main team (lower first; no main team or no priority last), then by how much of the profile is filled (higher first), then by uid; the API owns that order. Every `/v1/members-search` list request (the first page, later pages and the collection card previews) SHALL send `sort=priority:asc` in that case, and the URL's `Field,dir` lowercased as `field:dir` otherwise (`Name,asc|desc` → `name:asc|desc`), so a card's first members are the ones "See all" shows first. The server page and the browser SHALL build the sort the same way. Choosing Default SHALL remove the `sort` param; choosing A-Z or Z-A SHALL set `Name,asc` or `Name,desc`. The stats request SHALL NOT send `sort`. `sort` SHALL not count as a filter, and Reset SHALL not change because of it. With a search term the API keeps the order search had before LAB-3573.

The Impact order (`sort=impact:desc`, LAB-3573) was withdrawn after stakeholder feedback: the list no longer offers or requests it.

#### Scenario: Default order

- **GIVEN** a viewer opens `/members` with no `sort` param
- **WHEN** the list loads
- **THEN** the dropdown shows Default and the list request carries `sort=priority:asc`

#### Scenario: Back to Default

- **GIVEN** the URL has `sort=Name,desc`
- **WHEN** the viewer chooses Default
- **THEN** the `sort` param is removed and the list returns to Default order

### Requirement: Members collections are for directory admins

The pills, the collection cards, the "All members N" heading and the collection header SHALL show only to viewers with the `directory.admin.full` permission (`currentUser.rbac.effectivePermissions`), in every environment, while the groups roll out. Other viewers SHALL see the page as it was before the groups: the title search (with its own permission) and the sort stay, and no pill count, card preview, roles or stats request SHALL be made for them. An `isRecent=true` link SHALL still filter the list for every viewer.

#### Scenario: Viewer without admin access

- **GIVEN** a signed-in viewer without `directory.admin.full`
- **WHEN** they open `/members`
- **THEN** no pills, cards, "All members" heading or collection header show, and no preview or stats request is sent

### Requirement: Empty result

A search or pill with no match SHALL show the existing empty result.

#### Scenario: No match

- **GIVEN** the Investors pill is pressed
- **WHEN** the viewer searches for a name no investor has
- **THEN** the list shows the empty result
