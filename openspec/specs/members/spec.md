# members Specification

## Purpose

Describes how a member finds people on the Members list (`/members`): the search by the page title, the quick-filter pills, and the collection cards shown above the list when nothing is filtered.

## Requirements

### Requirement: Search sits by the page title

The Members list SHALL have one search field, named "Search members", next to "Members (N)", for viewers with the `directory.admin.full` permission; others SHALL see no search field. It SHALL write the `search` param (member and team names) after a 700 ms pause in typing, show the param's value when the page opens, and empty when Clear All runs. From 1024px it SHALL sit in the toolbar; below 1024px it SHALL sit under the "Members (N)" header. The filter rail SHALL NOT have a search field. The toolbar SHALL NOT have the old `searchBy` field.

#### Scenario: Search narrows the list

- **GIVEN** a viewer with `directory.admin.full` on `/members`
- **WHEN** they type "mira" in the search by the title
- **THEN** the URL gets `search=mira` and the list shows the members whose name or team matches

#### Scenario: No permission

- **GIVEN** a viewer without `directory.admin.full`
- **WHEN** they open `/members`
- **THEN** no search field shows, on desktop or mobile, and the rail has none either

### Requirement: Quick-filter pills

A row of pills SHALL sit under the toolbar: All, Founders, Investors, Researchers, New this month. The page SHALL NOT show a PL Staff pill or card. One pill at most is pressed. Each pill except All SHALL show its count: the `total` of `/v1/members-search` for that pill's params, with the viewer's token. Each pill SHALL set these params:

| Pill           | Params                                                                                |
| -------------- | ------------------------------------------------------------------------------------- |
| All            | none of the pill params                                                               |
| Founders       | `collection=founders`                                                                 |
| Investors      | `collection=investors`                                                                |
| Researchers    | `collection=researchers`                                                              |
| New this month | `isRecent=true` (approved members created in the last 30 days, without Job Aspirants) |

The API owns who is in each `collection`. Researchers match only members with a current `researcher`, `scientist` or `professor` role, leaving out roles that describe market or marketing research, current Protocol Labs staff, and members whose only match is a team tag (including DeSci, BCI or Frontier Tech). An old `collection=plStaff` link still filters the list and presses no pill. PL Staff members stay in All. Founders and Investors still leave them out. Choosing a pill SHALL first clear every pill param — `collection`, `roles`, `isInvestor`, `investorType`, `minTypicalCheckSize`, `maxTypicalCheckSize`, `investmentFocus`, `isRecent` — then set its own. The investor details and `roles` are cleared because a rail filter of those kinds must not stay on under a group. `search`, sort, view type and the other rail filters SHALL stay, except a filter the new pill's rail does not offer (see "Filters that fit each collection"), which SHALL be removed. Pressing the pressed pill SHALL return to All. A Founders, Investors or Researchers pill and its card SHALL not show when that group's count is 0. They SHALL stay shown while the count is unknown. The pressed pill SHALL follow the params: a pill is pressed when the pill params are exactly its own; All is pressed when none is set; when some are set but match no pill, no pill is pressed. A rail Roles filter SHALL press no pill. The server HTML and the first render SHALL show the pills, and at rest the loading cards and the "All members" heading, for the URL's own filters, so they never show a state the list does not have and the list does not move down when they come (LAB-3835). New this month SHALL show only when its count is 2 or more (as on Teams), and SHALL stay hidden while its count is unknown (loading or failed), so it never flashes in and out. While a count loads, its pill SHALL keep room for it, and New this month SHALL take its place unseen, not focusable and not announced, so a count of 2 or more does not wrap the row and move the list (LAB-3835). With it hidden, an `isRecent=true` link still filters the list, but no pill is pressed and no header shows, as for params that match no pill.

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
- **THEN** All never shows pressed and the cards never show; the first HTML has the pills with Investors pressed and the Investors header

#### Scenario: Empty group

- **GIVEN** `collection=researchers` matches no listed member
- **WHEN** a viewer opens `/members`
- **THEN** the Researchers pill and card do not show, and the other groups that have members do

#### Scenario: Few new members

- **GIVEN** fewer than 2 members joined in the last 30 days
- **WHEN** a viewer opens `/members?isRecent=true`
- **THEN** the list shows those members, the New this month pill does not show, no pill is pressed and no header shows

#### Scenario: Clear All

- **GIVEN** a pill is pressed
- **WHEN** the viewer presses Clear All in the rail
- **THEN** the pill params leave the URL and All is pressed

### Requirement: Members applied filters bar

When a filter narrows the members list, `AppliedFiltersBar` (see the design-system spec) SHALL head the list, below the pills and the collection header, and stick as on Teams (LAB-3821). It SHALL show the number of members on screen ("29 members", "1 member") and one chip per filter value: the collections, the search, the Teams collection a link sets, and each rail choice. An investment focus reads "Invests in AI", apart from the topic "AI". A pressed pill SHALL NOT be a chip: the count names it ("798 members in Founders"). When no pill shows the filter, it SHALL be a chip.

The chips, the rail's badge, "Filters (n)", the cards at rest and every Clear SHALL read one description of the filters (`getActiveMemberFilters`), which leaves out params the API does not apply and a switch written as `false`. Topics ask for members with office hours, and an investor type asks for investors. So Office hours next to topics, and "All investors" next to an investor type, SHALL NOT be filters of their own: taking them out would change nothing. They SHALL show once the topics or the types are gone.

Removing a chip, and Clear All in the rail, "Clear all" in the bar or the empty result's link, SHALL write the URL at once, not after the 700ms, with one push and one list request. A pick still waiting for the 700ms SHALL go in the same push. Clear SHALL keep the sort and the view. A removed collection SHALL take the filters only its rail offers with it. The chips SHALL change at the press; the count SHALL change with the list. From 640px to 1023px the page SHALL have the phone layout: one title, one Filters bar and this bar.

The server's first page and the browser's next pages SHALL send the same query (`toMembersListQuery`): each investment focus on its own, and no `hasOfficeHours=false` or `isInvestor=false`, which the API reads as on.

#### Scenario: Remove one filter

- **GIVEN** the roles Founder and Engineer are picked
- **WHEN** the viewer presses the Founder chip
- **THEN** Founder leaves the chips, the rail and the URL at once, and one request is sent for the new list

#### Scenario: Topics and office hours

- **GIVEN** `/members?topics=AI&hasOfficeHours=true`
- **THEN** the bar has one chip, AI, and "Filters" counts 1
- **WHEN** the viewer removes AI
- **THEN** the chip "Office hours" shows

### Requirement: Filters that fit each collection

The filter rail (desktop and the mobile filter sheet) SHALL offer only the filters of the chosen collection (LAB-3630), in this order:

| Collection                                            | Filters                                                                       |
| ----------------------------------------------------- | ----------------------------------------------------------------------------- |
| Founders (`collection=founders`)                      | Topics, Office Hours, Show PortCo founders                                    |
| Investors (`collection=investors`)                    | Investment Focus, Investor type, Typical Check Size                           |
| Researchers (`collection=researchers`)                | Team focus area, Topics                                                       |
| All, New this month, an old `collection=plStaff` link | Office Hours, Topics, Roles, Portfolio, Investors (with "Show all Investors") |

Topics matches skills, experience and Office Hours interests. Office Hours and Show PortCo founders keep their access rules: a viewer without that access does not see them. Investors SHALL NOT offer "Show all Investors". Researchers SHALL NOT offer funding or investor filters. With Founders, Investors or Researchers chosen, the rail SHALL start with "Filters for <collection>", so the viewer can tell which collection the filters affect. A link whose filters the collection's rail does not offer (e.g. `?collection=investors&topics=AI`) SHALL open without them: the URL is replaced, with no new history entry, so no hidden filter narrows the list.

Team focus area writes `researchFocusAreas` (titles, `|`-separated in the URL, a repeated param to the API). It keeps researchers with a current role on a visible Research team (tagged DeSci or BCI) in a selected top-level focus area. With none selected the list shows every eligible researcher, those without a Research team too. Its options come from `GET /v1/members-search/research-focus-areas` with the rail's search and topics (and `hasOfficeHours=true` with topics, as the list sends) and the viewer's token, each with its count; only areas with results SHALL be listed, and with none the section SHALL not show unless an area is selected, so a selected area can always be cleared.

#### Scenario: Researchers rail

- **GIVEN** a viewer presses Researchers
- **WHEN** the rail renders
- **THEN** it reads "Filters for Researchers" and offers Team focus area and Topics, and no investor, check size or funding filter

#### Scenario: Investors rail

- **GIVEN** a viewer presses Investors
- **WHEN** the rail renders
- **THEN** it offers Investment Focus, Investor type and Typical Check Size, and no "Show all Investors"

#### Scenario: Switching collection drops hidden filters

- **GIVEN** `/members?collection=founders&topics=AI&hasOfficeHours=true`
- **WHEN** the viewer presses Investors
- **THEN** the URL has `collection=investors` and no `topics` or `hasOfficeHours`

### Requirement: Collection cards at rest

When no list filter and no search is set (sort, view type and other URL params such as `utm_*` do not count), the page SHALL show three cards above the list, in this order: Founders, Investors and Researchers. A card whose count is 0 SHALL not show. Each card SHALL have an abstract art cover with a frosted panel holding its title and count, a "See all" button, and the first 3 members from `/v1/members-search` with the pill's params, `limit=3` and the list's sort (`sort=priority:asc` when the URL has none), in the API's order, with the viewer's token, each with avatar, name and "Team · Role", linking to `/members/<uid>`. The card SHALL NOT show a subtitle. "See all" and a press anywhere on the card outside a member link SHALL apply that card's pill. While a card's preview has not arrived, placeholders SHALL hold the count and the three rows, each row a circle and two lines in the row's own size. If the preview fails, the count and the rows SHALL stay empty; the title and See all stay. On phones the cards SHALL show the cover only. Any filter, search or pill SHALL hide the cards. An "All members N" heading (N = the list total) SHALL sit between the cards and the list, at rest only.

#### Scenario: See all

- **GIVEN** the viewer at rest on `/members`
- **WHEN** they press See all on the Researchers card
- **THEN** the Researchers pill is pressed and the cards go

#### Scenario: Preview still loading

- **GIVEN** the viewer at rest on `/members`
- **WHEN** a card's preview has not arrived
- **THEN** that card shows its title and See all, and placeholders for the count and the three rows

### Requirement: Collection header for a chosen pill

When Founders, Investors, Researchers or New this month is pressed, the page SHALL show that collection's header above the list in place of the cards: its title, then a stats strip "N members | N teams | N projects | N office hours held" from `GET /v1/members-search/stats` with the pill's own params only (as the pill counts, not the search or other rail filters), with the viewer's token. The Teams figure SHALL link to `/teams?memberCollection=<source>` and the Projects figure SHALL link to `/projects?memberCollection=<source>`. `<source>` is `founders`, `investors` or `researchers`, or `recent` for New this month. Those lists SHALL show the same teams and projects the figures count: a publicly visible active team whose main-team member is in the set, and a project that member contributes to. Each linked figure SHALL show a small open icon beside its label. The Members and Office Hours figures SHALL stay text. Office Hours SHALL be last. The header SHALL NOT show a subtitle. A zero figure SHALL be left out; a figure of 1 SHALL use the singular. The title SHALL show at once, with placeholders for the figures while they load; if the stats fail, the strip SHALL not show and the title stays. There are no breakdown lists. With no pill pressed, or params that match no pill, there is no header. On phones the figures SHALL sit in a two-up grid of tiles; from 640px in one row.

#### Scenario: Investors header

- **GIVEN** a viewer on `/members`
- **WHEN** they press Investors and then search for "ada"
- **THEN** the header reads "Investors" and the investor collection's totals, unchanged by the search

#### Scenario: Stats unavailable

- **GIVEN** `/v1/members-search/stats` answers with an error
- **WHEN** the viewer presses Founders
- **THEN** the header shows "Founders" without figures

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

### Requirement: Members collections are for every viewer

The pills, the collection cards, the "All members N" heading and the collection header SHALL show to every viewer of `/members`, signed in or not. Search SHALL stay under "Search sits by the page title": a viewer without `directory.admin.full` SHALL see no search field.

#### Scenario: Viewer without admin access

- **GIVEN** a signed-in viewer without `directory.admin.full`
- **WHEN** they open `/members`
- **THEN** the pills and collection cards show, and no search field shows

### Requirement: Loader while the list loads

From the moment the viewer changes a pill, a collection card, a rail filter, the search or the sort until the server's list for those params arrives, the page SHALL keep the old results (cards, empty result, invite prompt) on screen at half opacity, from 100ms after the change, with the global progress bar. The toolbar, search, pills and mobile filter bar SHALL not dim. The pills SHALL change at once; the cards, the "All members" heading and the pill header SHALL follow the new list (LAB-3650).

#### Scenario: Pill pressed

- **GIVEN** a viewer on `/members` with the unfiltered list
- **WHEN** they press Investors, the URL is written 700ms later, and the investors list arrives within 400ms of that
- **THEN** the Investors pill is pressed at once, the old cards dim until the list arrives, then the investors fade in with their header, and no skeleton shows

#### Scenario: Header waits for the list

- **GIVEN** a viewer on `/members` with the Founders list and its header
- **WHEN** they press Investors
- **THEN** the "Founders" header stays over the dimmed founders until the investors list arrives, and then the "Investors" header shows with it

### Requirement: Skeleton for a slow list

When the list has not arrived 400ms after the filter sync writes the URL for the filters on screen (700ms after a change, at once for Clear and a removed chip), a skeleton without a toolbar row SHALL stand in for the results until the list arrives. The half opacity, the 400ms wait and the fades are shared with Teams and Projects, so a change to one applies to all three (LAB-3653). A newer change SHALL wait for its own URL write. Clear All, like every other change, SHALL be one URL push with no extra refresh, so it sends one list request (LAB-3672). The toolbar, search, pills and mobile filter bar SHALL stay on screen, so focus, typing and the mobile filter sheet survive a slow load (LAB-3650).

#### Scenario: Slow connection

- **GIVEN** a viewer on `/members` on a throttled connection
- **WHEN** they turn on a rail filter
- **THEN** the old cards dim, the skeleton fades in over them 400ms after the URL write (1100ms after the change) with its tiles where the cards were, and it fades out over the new results when they arrive

#### Scenario: Typing across a slow load

- **GIVEN** a viewer typing in the members search on a slow connection
- **WHEN** they pause long enough for the skeleton to show, then type on
- **THEN** the search keeps its focus and every character, and only the results area shows the skeleton

#### Scenario: Mobile filter sheet

- **GIVEN** a viewer on `/members` on a phone with the filter sheet open
- **WHEN** they turn on a filter
- **THEN** the results dim (or the skeleton shows) behind the sheet, and the sheet stays open

### Requirement: Skeleton swap without an empty frame

The skeleton SHALL fade in over 150ms on top of the dimmed results, which hide only once it has fully shown, and fade out over 150ms on top of the new results when they arrive, so no frame shows neither. A list that arrives while it is still fading in SHALL show at once. In the card grid its tiles SHALL sit in the cards' grid (columns, gaps, padding) at a card's height, so the swap does not move the grid (LAB-3650).

#### Scenario: List arrives as the skeleton starts

- **GIVEN** a viewer whose list arrives just after the skeleton starts to fade in
- **WHEN** the list lands
- **THEN** the skeleton goes and the new cards show, with no empty frame between the dimmed cards and the new ones

### Requirement: Members page skeleton

The members page SHALL have one skeleton, shaped like the page, and use it in three places: the route's loading screen, the slow filter change, and the next page on scroll. On the loading screen it SHALL show the toolbar (the phone title row and filter bar below 1024px), the results in the cards' own grid or list (the URL's view) with a first page of tiles, and the filter rail with the real sections at their heights and a few checkbox rows in each. Each grid tile SHALL be a member card's size (162px tall, 206px from 1024px, 230px for a signed-in viewer, whose cards show a location row) and each list tile a row's height (142px, 112px from 1024px), with bones where the avatar, name and lines are. While the next page loads, six of the same tiles SHALL sit in the cards' grid or list below the cards. When the cards land nothing SHALL move: the tiles and the rail sections SHALL be within 2px of the real cards and sections. The rail waits in the browser for the URL before it shows; until then the server HTML SHALL hold the rail skeleton in the rail's column, so the cards do not paint full width and move right when the rail appears. Below 1024px the phone filter bar also shows only in the browser (LAB-2888); until then the server HTML SHALL hold its skeleton in the bar's box, so the cards do not move down when it appears. The shimmer is the shared skeleton sweep (design-system) (LAB-3658).

#### Scenario: First load on a slow connection

- **GIVEN** a visitor opening `/members` on a slow connection
- **WHEN** the page is still loading
- **THEN** the toolbar, the filter rail and member-card tiles show where the page will be, and the cards replace the tiles without moving

#### Scenario: Next page

- **GIVEN** a visitor scrolled to the end of the loaded members
- **WHEN** the next page loads
- **THEN** six member-card tiles show below the cards, in their grid, until the cards arrive

### Requirement: Only a new URL write starts the skeleton wait

A URL write from before the list last matched the filters (before Back, on an earlier visit, or from a demo-day page) SHALL NOT start the skeleton wait. After Back or Forward, choosing the filters the viewer left SHALL write the URL again (LAB-3650).

#### Scenario: Same filter after Back

- **GIVEN** a viewer who turned on a rail filter, got its list, and went Back to the unfiltered list
- **WHEN** they turn on the same filter again
- **THEN** the URL is written again 700ms later, the old cards dim until then, and the skeleton shows only if the list has not arrived 400ms after that write

### Requirement: Picks made while the list loads

A filter picked or unpicked while the list for an earlier change is still loading SHALL stay as the viewer left it: in the rail, in the URL and in the list that arrives. The filter sync SHALL write each change once, built on the last URL it wrote, and SHALL NOT read its own write back into the filters when it lands. A URL it did not write (Back, Forward, a link) SHALL still be read into the filters (LAB-3651).

#### Scenario: Second topic while the first loads

- **GIVEN** a visitor on `/members` on a slow connection
- **WHEN** they tick "engineering", and tick "strategy" while the list for "engineering" is still loading
- **THEN** both stay ticked, the URL gets `topics=engineering|strategy`, and the list that arrives is for both

#### Scenario: Unpick while the pick loads

- **GIVEN** a visitor on `/members` who ticked a topic whose list is still loading
- **WHEN** they untick it and wait
- **THEN** the URL is written without it, and the topic does not come back when the earlier list arrives

#### Scenario: Back after quick picks

- **GIVEN** a visitor who ticked two topics in quick succession and got their list
- **WHEN** they press Back
- **THEN** the rail shows the filters of the URL that Back returned to

### Requirement: Back before the list arrives

Back or Forward SHALL show the filters and the list of the URL it went to, also while the list for a change is still loading, and also when that URL holds the same query as the one on screen (LAB-3825). A URL whose query differs from the page's own only in its encoding (a link with a raw `|`) SHALL be rewritten in place: no new history entry, no list request, and the `#hash` stays. This SHALL hold for every page that uses `FilterStoreUrlSync`.

#### Scenario: Back to an entry with the same query

- **GIVEN** a visitor on `/members?roles=Founder%7CEngineer` with an entry for the same query behind
- **WHEN** they remove "Engineer" and press Back before the new list arrives
- **THEN** both roles are chosen, their list shows with no skeleton, and removing "Engineer" again writes the URL

#### Scenario: A link with a raw separator

- **GIVEN** a visitor who opens `/members?roles=Founder|Engineer` from another page
- **WHEN** the list shows and they press Back once
- **THEN** they are on the page they came from

### Requirement: Members page motion

On the members page only transform and opacity SHALL animate, except the member card's hover ring (mouse only) and the filter controls' hover `border-color`, `background-color`, `color` and `filter`, all 150ms. New results and the next page of cards SHALL fade in over 150ms, all at once; the first cards of a list SHALL NOT. Search typing and keyboard actions SHALL not animate. Under reduced motion nothing SHALL animate, and the skeleton wait still applies (LAB-3650).

#### Scenario: Reduced motion

- **GIVEN** a viewer whose system asks for reduced motion
- **WHEN** they change a filter on a slow connection
- **THEN** the old cards dim and the skeleton shows at full opacity in their place 400ms after the URL write, with no fade either way

The Grid/List view toggle's 150ms cross-fade is deferred: Members has no view toggle since LAB-3573. When one returns, it SHALL reuse LAB-3648's sliding pill.

### Requirement: Filter sheet motion

The mobile filter sheet (shared by Members, Teams, Projects, Deals, AI Apps, All Events and Jobs) and its backdrop SHALL come in together over 250ms on `cubic-bezier(0.23, 1, 0.32, 1)`. On close, the sheet SHALL slide down and fade out with its backdrop over 200ms, and SHALL stay mounted until then. For a viewer who asks for reduced motion, the sheet SHALL open and close at once (LAB-3650). From 768px the sheet is a centred dialog and SHALL NOT show the bottom sheet's drag handle (LAB-3653).

#### Scenario: Sheet closed

- **GIVEN** a viewer on a phone with the filter sheet open
- **WHEN** they press Apply filters
- **THEN** the sheet slides down and fades out with its backdrop, then leaves the page

### Requirement: Empty result

A search or pill with no match SHALL show the existing empty result.

#### Scenario: No match

- **GIVEN** the Investors pill is pressed
- **WHEN** the viewer searches for a name no investor has
- **THEN** the list shows the empty result
