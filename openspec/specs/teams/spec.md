# teams Specification

## Purpose

What the teams directory listing at `/teams` gives a search engine crawler and a visitor: the first page of teams, with a link to each team profile, in the first HTML response.

## Requirements

### Requirement: The teams list is in the server HTML

The first HTML response for `/teams` SHALL contain the first page of teams for the URL's filters. Each listed team SHALL have its name and a link to `/teams/<uid>`, readable without running JavaScript.

#### Scenario: Unfiltered list, fetched without JavaScript

- **GIVEN** the directory has more teams than one page holds
- **WHEN** a client without cookies requests `/teams` and reads the HTML without running scripts
- **THEN** the HTML contains one page of teams, each with its name and an `<a href="/teams/<uid>">` link
- **AND** the HTML contains the list's toolbar with the total team count

#### Scenario: Filtered URL, fetched without JavaScript

- **GIVEN** a URL with a filter, such as `/teams?searchBy=<text>`
- **WHEN** a client without cookies requests it and reads the HTML without running scripts
- **THEN** the listed teams are the same teams the browser shows for that URL after it loads

#### Scenario: API failure on the server

- **GIVEN** the teams API fails while the server renders `/teams`
- **WHEN** the page loads in the browser
- **THEN** the browser loads the list itself, as it does today

### Requirement: The teams list behaves as before once loaded

Once `/teams` has loaded in the browser, filtering, sorting, the All and Following tabs, infinite scroll and following a team SHALL work as they do today. The server-rendered first page SHALL NOT be shown for any other combination of filters.

#### Scenario: Visitor changes a filter

- **GIVEN** `/teams` has loaded with the server-rendered first page
- **WHEN** the visitor selects a filter
- **THEN** the list shows the teams for that filter, not the server-rendered page

#### Scenario: Visitor scrolls past the first page

- **GIVEN** `/teams` has loaded with the server-rendered first page
- **WHEN** the visitor scrolls to the end of the list
- **THEN** the next page of teams loads and appends, as today

#### Scenario: No hydration error

- **GIVEN** a browser opens `/teams`, with or without filters in the URL
- **WHEN** the page hydrates
- **THEN** the browser console shows no hydration mismatch error

### Requirement: The focus area filter is in the URL

A focus area picked in the Teams rail or sheet SHALL be written to the URL as `focusAreas`, the picked titles joined by `|` (a title with `&` is encoded), and read back from it on load and on Back/Forward. Unticking the last pick or Clear All SHALL take `focusAreas` off the URL. Ticking an area SHALL still drop its picked parents and children. A focus area pick SHALL count as an applied filter (LAB-3671).

#### Scenario: Reload after a pick

- **GIVEN** the visitor ticks "Neurotech" on `/teams`
- **WHEN** the visitor reloads the page
- **THEN** the URL has `focusAreas=Neurotech`, the "Neurotech" box is ticked and the list shows its teams

#### Scenario: Back after a pick

- **GIVEN** the visitor ticked "Neurotech" on `/teams`
- **WHEN** the visitor presses Back
- **THEN** the URL has no `focusAreas` and no focus area box is ticked

#### Scenario: A link with a raw separator

- **GIVEN** a visitor who opens `/teams?tags=AI|DeSci` from another page
- **WHEN** they press Back once
- **THEN** they are on the page they came from (LAB-3825)

### Requirement: Teams filter loading

From a filter change (rail, sheet, pill, search, sort, the All and Following tabs) until the browser's list for the new filters arrives, the page SHALL keep the previous filters' teams on screen at half opacity, from 100ms after the change, with the global progress bar. The toolbar, search, pills and the phone filter sheet SHALL stay on screen and usable. The filter rail and the sheet's filters SHALL keep their sections, with the last counts, while the counts for the new filters load: they SHALL NOT change to the rail skeleton or change height, and the new counts show when they arrive. When the list has not arrived 400ms after its request started (the request starts with the change), a skeleton of team-card tiles in the cards' grid SHALL stand in for the cards until it arrives, fading in over the dimmed cards and out over the new ones. The page skeleton SHALL show only before any list has loaded. The values are shared with Members and Projects. Under reduced motion nothing fades, and the 400ms wait still applies (LAB-3653). Under reduced motion the rail's focus-area chevrons and the cards' "N new posts" chips SHALL NOT animate either.

While the previous list is on screen, what belongs to it SHALL stay as it was: the Add card and the empty result of the All list, or no Add card and the Following empty state of the Following list. They SHALL change to the new tab's only when its list arrives. A request that waits for the network (offline) SHALL count as started: the skeleton stands in after 400ms, and the new list shows when the connection is back.

#### Scenario: Fast list

- **GIVEN** a visitor on `/teams` with a list loaded
- **WHEN** they turn on a filter and its list arrives within 400ms
- **THEN** the old cards dim until it arrives, the new cards show, and no skeleton shows

#### Scenario: Slow list

- **GIVEN** a visitor on `/teams` on a slow connection
- **WHEN** they turn on a filter
- **THEN** the old cards dim, the skeleton tiles fade in over them 400ms after the request, and the new cards show when the list arrives

#### Scenario: All to Following on a slow connection

- **GIVEN** an approved member on the All tab, with the Add card first in the grid
- **WHEN** they pick Following
- **THEN** the dimmed All list keeps its Add card, and the Following list shows without it when it arrives

#### Scenario: Phone filter sheet

- **GIVEN** a visitor on a phone with the Teams filter sheet open
- **WHEN** they tick a filter in it
- **THEN** the sheet stays open while the list behind it dims and reloads, until they close it

### Requirement: Teams page skeleton

The teams page SHALL have one skeleton, shaped like the page, and use it in three places: the route's loading screen (and while the client loads the first list or the first filter values), the slow filter change, and the next page on scroll. On the loading screen it SHALL show the toolbar (the phone title row and filter bar below 1024px), the cards' grid with a first page of tiles, and the filter rail with the real sections at their heights and a few checkbox rows in each. Each tile SHALL be a team card's size (168px tall, 261px from 1024px) with bones where the logo, name, description and tags are. While the next page loads, six of the same tiles SHALL sit in the cards' grid below the cards. When the cards land nothing SHALL move: the tiles and the rail sections SHALL be within 2px of the real cards and sections. The rail waits in the browser for the URL before it shows; until then the server HTML SHALL hold the rail skeleton in the rail's column, so the cards do not paint full width and move right when the rail appears. The shimmer is the shared skeleton sweep (design-system) (LAB-3658).

#### Scenario: First load on a slow connection

- **GIVEN** a visitor opening `/teams` on a slow connection
- **WHEN** the page is still loading
- **THEN** the toolbar, the filter rail and team-card tiles show where the page will be, and the cards replace the tiles without moving

### Requirement: Teams sort

The toolbar's sort dropdown SHALL offer Default, A-Z (Ascending) and Z-A (Descending), with Default selected when the URL has no `sort`; Default is the API's team priority order (no `sort` sent; `Name,default` sends `name:default`). The mobile Filters bar SHALL offer A-Z and Z-A as before LAB-3573. The URL's `Field,dir` SHALL be sent lowercased as `field:dir`. The server page and the browser SHALL build the same query (`buildTeamsListQuery`), so the server page stays the list's key, and the collection card previews and pill counts SHALL send the same sort as the list.

The Impact order (`sort=impact:desc`, LAB-3573) was withdrawn after stakeholder feedback: the list no longer offers or requests it.

#### Scenario: Default order

- **GIVEN** a viewer opens `/teams` with no `sort` param
- **WHEN** the list loads
- **THEN** the dropdown shows Default and the list request carries no `sort`

### Requirement: Teams search sits by the page title

The Teams list SHALL have one search field, named "Search teams" with the placeholder "Search for a team", next to "Teams (N)", for viewers with the `directory.admin.full` permission; others SHALL see no search field. It SHALL write the `searchBy` param after a 700 ms pause in typing, show the param's value when the page opens, and empty when Clear All runs. From 1024px it SHALL sit in the toolbar; below 1024px it SHALL sit under the "Teams (N)" header. The filter rail SHALL NOT have a Team Search section.

#### Scenario: Search narrows the list

- **GIVEN** a viewer with `directory.admin.full` on `/teams`
- **WHEN** they type "spark" in the search by the title
- **THEN** the URL gets `searchBy=spark` and the list shows the teams that match

#### Scenario: No permission

- **GIVEN** a viewer without `directory.admin.full`
- **WHEN** they open `/teams`
- **THEN** no search field shows, on desktop or mobile, and the rail has none either

### Requirement: Teams quick-filter pills

A row of pills SHALL sit under the toolbar: All, Startups, Investment funds, R&D focused, New this month. One pill at most is pressed. The server HTML and the first render SHALL show the pills, and at rest the loading cards and the "All teams" heading, for the URL's own filters, and none of them on the Following tab, so the list does not move down when they come (LAB-3835). A `status` link SHALL show an admin its filter chip and no cards from the server HTML on; while a signed-in viewer's permissions are not known, it SHALL show no cards. Each pill except All SHALL show its count: the `total` of `/v1/teams-search` for that pill's params, in the page's sort, with the viewer's token only when signed in. Each pill SHALL set existing list params:

| Pill             | Params                                                                               |
| ---------------- | ------------------------------------------------------------------------------------ |
| All              | none of the pill params                                                              |
| Startups         | `startups=true` (Pre-seed through Series E, or membership source Venture Investment) |
| Investment funds | `isFund=true`                                                                        |
| R&D focused      | `tags=DeSci\|BCI`                                                                    |
| New this month   | `isRecent=true` (teams created in the last 30 days)                                  |

Choosing a pill SHALL first clear every pill param — `fundingStage`, `startups`, `isFund`, `investmentFocus`, `minTypicalCheckSize`, `maxTypicalCheckSize`, `tags`, `isRecent` — then set its own. `startups=true` keeps a team at Pre-seed, Seed, Series A, Series B, Series C, Series D or Series E, or a team whose membership source is Venture Investment, and the list's visibility rules still leave out an inactive or hidden team. A funding-stage choice in the rail stays the stages only and does not press Startups. Frontier Tech alone does not qualify a team for R&D focused. Investment focus and check size are cleared because the rail applies them to funds only. `searchBy`, sort, the Following tab and the other rail filters SHALL stay. Pressing the pressed pill SHALL return to All. A pill is pressed when the set pill params are exactly its own (`fundingStage` and `tags` compared as sets, in any order); All is pressed when none is set; when some are set but match no pill, no pill is pressed. The pills and cards SHALL not show until the page's filters have been read from the URL. On the Following tab there are no pills, cards or header. New this month SHALL show only when its count is 2 or more, and SHALL stay hidden while its count is unknown (loading or failed), so it never flashes in and out. While a count loads, its pill SHALL keep room for it, and New this month SHALL take its place unseen, not focusable and not announced, so a count of 2 or more does not wrap the row and move the list (LAB-3835). Hidden or unapproved teams do not count, because the count is the list total. With it hidden, an `isRecent=true` link still filters the list, but no pill is pressed and no header shows, as for params that match no pill.

#### Scenario: Switching pills

- **GIVEN** `/teams?isFund=true&minTypicalCheckSize=10&searchBy=lab` with Investment funds pressed
- **WHEN** the viewer presses R&D focused
- **THEN** the URL has `searchBy=lab&tags=DeSci|BCI` and no `isFund` or check size

#### Scenario: Rail tags in another order

- **GIVEN** the viewer checks BCI and DeSci in the rail's Tags
- **WHEN** the pills render
- **THEN** R&D focused is pressed

#### Scenario: Few new teams

- **GIVEN** fewer than 2 teams joined in the last 30 days
- **WHEN** a viewer opens `/teams?isRecent=true`
- **THEN** the list shows those teams, the New this month pill does not show, no pill is pressed and no header shows

#### Scenario: Clear All

- **GIVEN** a pill is pressed
- **WHEN** the viewer presses Clear All in the rail
- **THEN** the pill params leave the URL and All is pressed

### Requirement: Teams applied filters bar

When a filter narrows the teams list, `AppliedFiltersBar` (see the design-system spec) SHALL head the list, below the pills and the collection header, and stick under the site header, or below 1024px under the Filters bar (LAB-3820). It SHALL show the number of teams on screen ("29 teams", "1 team") and one chip per filter value: the collections, the search, the member collection a link sets, and each rail choice. An investment focus reads "Invests in AI", apart from the tag "AI". A pressed pill SHALL NOT be a chip: the count names it ("468 teams in Startups"). With no chips the bar SHALL take no height until the collection header above has scrolled away. On the Following tab, and while New this month is hidden, no pill shows the filter, so it SHALL be a chip.

The chips, the rail's badge, "Filters (n)", the cards at rest and every Clear SHALL read one description of the filters (`getActiveTeamFilters`). It SHALL leave out params the API does not apply, a switch written as `false`, and `status` next to a member collection. Clear All in the rail, "Clear all" in the bar and the empty result's link SHALL each remove every filter in one step and keep the sort and the Following tab. Removing Investment funds SHALL also remove the check size and the investment focus.

The rail's "Priority NA" SHALL be sent to the API as `NA`. `isFund=false` in a link SHALL NOT be sent.

#### Scenario: Remove one filter

- **GIVEN** the tags AI and Web3 are picked
- **WHEN** the viewer presses the AI chip
- **THEN** AI leaves the chips, the rail and the URL, and one request is sent for the new list

#### Scenario: A pill and a filter

- **GIVEN** the Startups pill is pressed and Neurotech is picked
- **THEN** the bar reads "11 teams in Startups" with one chip, Neurotech, and "Filters" counts 2

#### Scenario: Clear all keeps the view

- **GIVEN** the Following tab, sorted Z-A, with two tags picked
- **WHEN** the viewer presses "Clear all"
- **THEN** the tags go, and the Following tab and the sort stay

### Requirement: Teams collection cards at rest

When no list filter and no search is set (sort, page, the Following tab and URL params the list does not track do not count), the page SHALL show three cards above the list: Startups, Investment funds and R&D focused, with the same cover, panel, count and "See all" as the Members cards. The card SHALL NOT show a subtitle. Each card SHALL list the first 3 teams from `/v1/teams-search` with the pill's params, `limit=3` and the page's sort, each with its logo (or the default team logo), name and its first two industry tags joined with " · ", linking to `/teams/<uid>`. "See all" and a press anywhere on the card outside a team link SHALL apply that card's pill. While a card's preview has not arrived, placeholders SHALL hold the count and the three rows, each row a rounded square and two lines in the row's own size. If the preview fails, the count and the rows SHALL stay empty; the title and See all stay. An "All teams N" heading (N = the list total) SHALL sit between the cards and the list, at rest only. Any filter, search or pill SHALL hide the cards. The team grid SHALL fill the content width so its edges line up with the pills and cards.

#### Scenario: See all

- **GIVEN** the viewer at rest on `/teams`
- **WHEN** they press See all on the Investment funds card
- **THEN** the Investment funds pill is pressed and the cards go

#### Scenario: Preview still loading

- **GIVEN** the viewer at rest on `/teams`
- **WHEN** a card's preview has not arrived
- **THEN** that card shows its title and See all, and placeholders for the count and the three rows

### Requirement: Teams collection header for a chosen pill

When a pill other than All is pressed, the page SHALL show that collection's header above the list in place of the cards: its title, then a stats strip "N teams | N members | N projects | N posts this month" from `GET /v1/teams-search/stats` with the pill's own params only (not the search or other rail filters), with the viewer's token only when signed in. The Members figure SHALL link to `/members?teamCollection=<pill>` and the Projects figure SHALL link to `/projects?teamCollection=<pill>`. `<pill>` is `startups`, `funds`, `research`, or `recent`. Those lists SHALL show the same members and projects the figures count: a directory-listed member with a current role on one of the collection's teams, and a project that team maintains or contributes to. Each linked figure SHALL show a small open icon beside its label. The Teams and Posts figures SHALL stay text. The header SHALL NOT show a subtitle. A zero figure SHALL be left out; a figure of 1 SHALL use the singular. Placeholders SHALL hold the figures while they load; if the stats fail, the strip SHALL not show and the title stays. There are no breakdown lists.

#### Scenario: Funds header

- **GIVEN** a viewer on `/teams`
- **WHEN** they press Investment funds and then search for "capital"
- **THEN** the header reads "Investment funds" and the funds' totals, unchanged by the search

### Requirement: Teams collections are for every viewer

The pills, the collection cards, the "All teams N" heading and the collection header SHALL show to every viewer of `/teams`, signed in or not, except on the Following tab. Search SHALL stay under "Teams search sits by the page title": a viewer without `directory.admin.full` SHALL see no search field.

#### Scenario: Viewer without admin access

- **GIVEN** a signed-in viewer without `directory.admin.full`
- **WHEN** they open `/teams`
- **THEN** the pills and collection cards show, and no search field shows

### Requirement: Teams empty result under the pills

A search or pill with no match SHALL show the existing empty result under the search and the pills, so the viewer can choose another pill or All. The Following tab with no followed team SHALL show its own empty state.

#### Scenario: No match

- **GIVEN** the R&D focused pill is pressed
- **WHEN** the viewer searches for a name no research team has
- **THEN** the pills stay and the list shows the empty result

### Requirement: Team viewers page access

`/teams/{uid}/viewers` SHALL exist unless `NEXT_PUBLIC_SHOW_TEAM_VIEWERS` is `false` (on by default). It SHALL be for signed-in members; a signed-out visitor SHALL go to sign-in and come back with the same `utm_*` parameters. Only the team's current members (leads included) and directory admins SHALL see the viewers; the API decides who that is. Anyone else SHALL see a short "only the team's members" message. An unknown team SHALL be not found. The page SHALL NOT be indexed.

#### Scenario: Flag off

- **GIVEN** `NEXT_PUBLIC_SHOW_TEAM_VIEWERS` is `false`
- **WHEN** anyone opens `/teams/acme/viewers`
- **THEN** they get the not-found page

#### Scenario: Signed-out lead from the email

- **GIVEN** the flag is on and Acme's team lead is signed out
- **WHEN** they open `/teams/acme/viewers?utm_source=activation_email&utm_medium=email&utm_campaign=f1`
- **THEN** they are asked to sign in
- **AND** after signing in they land on `/teams/acme/viewers` with the same `utm_*` parameters

#### Scenario: Team lead sees the viewers

- **GIVEN** the flag is on and the signed-in member leads Acme
- **WHEN** they open `/teams/acme/viewers`
- **THEN** they see the list of members who viewed Acme's team profile in the last 2 weeks

#### Scenario: Team member who is not a lead sees the viewers

- **GIVEN** the flag is on and the signed-in member is on Acme's team but does not lead it
- **WHEN** they open `/teams/acme/viewers`
- **THEN** they see the list of viewers

#### Scenario: Directory admin sees the viewers

- **GIVEN** the flag is on and the signed-in member is a directory admin who is not on Acme's team
- **WHEN** they open `/teams/acme/viewers`
- **THEN** they see the list of viewers

#### Scenario: Member outside the team who is not an admin

- **GIVEN** the flag is on and the signed-in member is not on Acme's team and not a directory admin
- **WHEN** they open `/teams/acme/viewers`
- **THEN** they see "Only Acme’s team members can see who viewed its team profile." and a "Back to Acme" link
- **AND** no viewer's name is on the page

#### Scenario: Unknown team

- **GIVEN** the flag is on
- **WHEN** a signed-in member opens `/teams/<uid that is no team>/viewers`
- **THEN** they get the not-found page

### Requirement: Team viewers window wording

The window SHALL be worded from the API's `windowDays`, the same window the F1 email uses: 14 days reads "2 weeks", so the page says "{N} members viewed {Team}’s team profile in the last 2 weeks." and "{N} viewers · last 2 weeks". A window of whole weeks SHALL be worded in weeks, any other in days.

#### Scenario: The API's window is worded on the page

- **GIVEN** the API answers with `windowDays` 30 and 3 viewers for Acme
- **WHEN** its lead opens the viewers page
- **THEN** they see "3 members viewed Acme’s team profile in the last 30 days." and "3 viewers · last 30 days"

### Requirement: Team viewers page content

The viewers page SHALL match the Figma frame "F1 landing · Who viewed Acme" on desktop and mobile: a "Back to {Team}" link, the title "Who viewed {Team}", "{N} members viewed {Team}’s team profile in the last 2 weeks.", a list headed "{N} viewers · last 2 weeks" with the role mix as the API words it, one row per viewer (most recent first), and the note "Only signed-in members who opened {Team}’s team page are counted. Someone who came back counts once." Counts of 1 SHALL use the singular.

#### Scenario: Three viewers, one an investor, everything missing

- **GIVEN** Acme had 3 different viewers in the last 2 weeks: an investor who viewed twice, 2 days ago last; a founder 6 days ago; an engineer 12 days ago
- **AND** Acme has no focus areas, no upcoming events and no deal
- **WHEN** its lead opens the viewers page
- **THEN** they see "3 members viewed Acme’s team profile in the last 2 weeks." and "3 viewers · last 2 weeks" with "1 investor · 1 founder · 1 engineer"
- **AND** the first row shows the investor with an Investor badge and "Viewed 2 times · last 2 days ago"
- **AND** the second row shows "Viewed 6 days ago"
- **AND** the missing card lists Focus areas, Events you’re going to and Deals for network teams

### Requirement: Team viewers rows

Each viewer row SHALL show the avatar, the name, an Investor badge for investors, "{role} · {team}", and "Viewed {n} times · last {when}" when they viewed more than once, otherwise "Viewed {when}". The whole row SHALL open that member's profile.

#### Scenario: Row opens the member

- **GIVEN** the lead is on the viewers page
- **WHEN** they click a viewer's row
- **THEN** that member's profile opens

### Requirement: Team viewers outside the network

When the API's `outsideNetwork.count` (V, signed-out visitors, LAB-3556) is above 0, the line SHALL read "{M} members and {V} visitors outside the network viewed {Team}’s team profile in the last 2 weeks." with M = `total` - V (singular for 1; with M = 0 only the visitors part), the heading SHALL count `total`, the role mix SHALL stay, and one row SHALL follow the member rows (no empty line). With V = 0, or an API without `outsideNetwork`, the page SHALL read as before.

#### Scenario: Three members and twelve visitors

- **WHEN** Acme's lead opens the viewers page with three member viewers and twelve signed-out visitors
- **THEN** they see "3 members and 12 visitors outside the network viewed Acme’s team profile in the last 2 weeks." and "15 viewers · last 2 weeks"

#### Scenario: Only visitors

- **WHEN** Acme had no member viewer and four signed-out visitors
- **THEN** the line reads "4 visitors outside the network viewed Acme’s team profile in the last 2 weeks." and the empty line is not shown

### Requirement: Team viewers outside-network row and note

The row SHALL show a neutral person avatar, "{V} visitors outside the network", "Viewed without signing in, so names aren't shown." and "Last visit {time}" (left out with no date), the same row as the member viewers page. It SHALL name nobody and SHALL not be a link or a button. With V above 0 the note SHALL read "Everyone who opened {Team}’s team page is counted, signed in or not. Someone who came back counts once."

#### Scenario: Visitors row

- **WHEN** Acme has 12 signed-out visitors, the latest a day ago
- **THEN** the last row reads "12 visitors outside the network", "Viewed without signing in, so names aren't shown." and "Last visit 1 day ago", and it opens nothing
- **AND** the note no longer says only signed-in members are counted

### Requirement: Missing from your team profile card

The viewers page SHALL show a "Missing from your team profile" card that lists only the team's empty fields, in this order: "Focus areas", "Events you’re going to", "Deals for network teams", with a "Keep your team profile up to date" button that opens the team profile in edit mode. With nothing missing there SHALL be no card.

#### Scenario: Keep the profile up to date

- **GIVEN** the lead is on the viewers page and something is missing
- **WHEN** they click "Keep your team profile up to date"
- **THEN** Acme's team profile opens in edit mode

#### Scenario: Nothing missing

- **GIVEN** Acme has focus areas, an upcoming event and a deal
- **WHEN** its lead opens the viewers page
- **THEN** there is no "Missing from your team profile" card

### Requirement: Missing card only for viewers who may edit the team

The "Missing from your team profile" card and its button SHALL show only to a viewer who may edit the team: its leads, its Team Admins and directory admins, the same rule as `?edit=profile`. Other team members SHALL see the viewers with no card.

#### Scenario: Team member who may not edit the team

- **GIVEN** a signed-in member of Acme who is neither a lead nor a Team Admin of it, and something is missing
- **WHEN** they open the viewers page
- **THEN** they see the viewers
- **AND** there is no "Missing from your team profile" card and no "Keep your team profile up to date" button

#### Scenario: Directory admin

- **GIVEN** a signed-in directory admin who is not on Acme's team, and something is missing
- **WHEN** they open the viewers page
- **THEN** they see the "Missing from your team profile" card once their admin role has loaded

### Requirement: Team viewers page states

With no viewers the page SHALL say so and show an empty list. When the viewers cannot be loaded it SHALL say so and offer "Try again". On a phone it SHALL be one column.

#### Scenario: No viewers

- **GIVEN** nobody counted viewed Acme's team profile in the last 2 weeks
- **WHEN** its lead opens the viewers page
- **THEN** they see "No members viewed Acme’s team profile in the last 2 weeks." and an empty list headed "0 viewers · last 2 weeks"

#### Scenario: The viewers cannot be loaded

- **GIVEN** the viewers API fails with a server error
- **WHEN** the lead opens the viewers page
- **THEN** they see "We couldn't load this page." and a "Try again" button
- **AND** "Try again" loads the page again

#### Scenario: Phone width

- **GIVEN** a 390px-wide screen
- **WHEN** the lead opens the viewers page
- **THEN** the page is one column: header, list, note, then the missing card, with the role mix under the list title

### Requirement: Team viewers page analytics

The viewers page SHALL send `team-viewers-page-viewed` once per load when the list shows (team uid, viewer count, investor count, missing fields, `utm_source`, `utm_campaign`), `team-viewers-member-clicked` on a row click (team uid, member uid, position, investor flag) and `team-viewers-update-profile-clicked` on the profile button (team uid, missing fields). No event SHALL carry a viewer's name. The not-allowed and error states SHALL send none of them.

#### Scenario: Lead arrives from the email

- **GIVEN** Acme's lead opens `/teams/acme/viewers?utm_source=activation_email&utm_medium=email&utm_campaign=f1` and has 3 viewers, 1 an investor
- **WHEN** the page shows the list
- **THEN** `team-viewers-page-viewed` is sent once with `viewerCount` 3, `investorCount` 1, `utm_source` "activation_email" and `utm_campaign` "f1"

#### Scenario: Lead opens a viewer

- **GIVEN** the lead is on the viewers page
- **WHEN** they click the second row
- **THEN** `team-viewers-member-clicked` is sent with that member's uid and `position` 2

#### Scenario: Lead clicks the profile button

- **GIVEN** the lead is on the viewers page
- **WHEN** they click "Keep your team profile up to date"
- **THEN** `team-viewers-update-profile-clicked` is sent with the missing fields

### Requirement: Team profile opens in edit mode from a link

`/teams/{uid}?edit=profile` SHALL open the team's main edit form for the team's leads, its Team Admins and directory admins. A signed-out visitor SHALL go to sign-in and come back to the edit form with the same `utm_*` parameters. Anyone else SHALL see the normal profile. Once handled, `edit` SHALL leave the address (the `utm_*` parameters stay), so a reload shows the normal profile. This SHALL NOT depend on the viewers page flag.

#### Scenario: Lead clicks the email button

- **GIVEN** Acme's lead is signed in
- **WHEN** they open `/teams/acme?edit=profile&utm_source=activation_email`
- **THEN** Acme's profile shows its edit form
- **AND** the address becomes `/teams/acme?utm_source=activation_email`

#### Scenario: Directory admin

- **GIVEN** a signed-in directory admin who does not lead Acme
- **WHEN** they open `/teams/acme?edit=profile`
- **THEN** Acme's profile shows its edit form

#### Scenario: Signed-out lead

- **GIVEN** Acme's lead is signed out
- **WHEN** they open `/teams/acme?edit=profile`
- **THEN** they are asked to sign in
- **AND** after signing in Acme's profile opens with its edit form

#### Scenario: Member without edit rights

- **GIVEN** a signed-in member who is not a lead or a Team Admin of Acme and not a directory admin
- **WHEN** they open `/teams/acme?edit=profile`
- **THEN** they see Acme's normal profile with no edit form
- **AND** `edit` is removed from the address

#### Scenario: Reload after editing

- **GIVEN** the lead opened the edit form from `?edit=profile` and closed it
- **WHEN** they reload the page
- **THEN** the normal profile shows, not the edit form

### Requirement: Team profile opens the news post form from a link

`/teams/{uid}?post=news` SHALL open the team news post form for a viewer who may post team news (the team's members and directory admins, active teams only). A signed-out visitor SHALL go to sign-in and come back with `post=news` and the same `utm_*` parameters. Anyone else SHALL see the normal profile. Once handled, `post` SHALL leave the address (the `utm_*` parameters stay). Opening from the link SHALL NOT send `team-news-create-clicked`.

#### Scenario: Lead clicks "Post team updates" in the email

- **GIVEN** Acme's lead is signed in
- **WHEN** they open `/teams/acme?post=news&utm_source=activation_email`
- **THEN** Acme's profile shows the news post form
- **AND** the address becomes `/teams/acme?utm_source=activation_email`

#### Scenario: Directory admin

- **GIVEN** a signed-in directory admin who is not on Acme's team
- **WHEN** they open `/teams/acme?post=news`
- **THEN** the news post form opens once their admin role has loaded

#### Scenario: Signed-out lead

- **GIVEN** Acme's lead is signed out
- **WHEN** they open `/teams/acme?post=news`
- **THEN** they are asked to sign in
- **AND** after signing in Acme's profile opens with the news post form

#### Scenario: Member who may not post

- **GIVEN** a signed-in member who is not on Acme's team and not an admin
- **WHEN** they open `/teams/acme?post=news`
- **THEN** they see Acme's normal profile with no post form
- **AND** `post` is removed from the address

### Requirement: Opening a team profile records a view

When a signed-in member opens a team's profile page (`/teams/<uid>`), the browser SHALL send one `POST /v1/teams/<uid>/views` for that team per page load, with the member's token and the uid the page resolved (not an Airtable id from the URL). A signed-out visitor SHALL send the same call without a token, with the first-party cookie `plVisitorId` (a random UUID, 90 days, created on first use) in the header `X-Visitor-Id` (LAB-3554); with no id, including when the browser does not keep the cookie, the browser SHALL send nothing (LAB-3572). The request SHALL NOT delay the page, show an error, retry, or sign the member out. The team's applicants and fundraising pages SHALL NOT record a view.

#### Scenario: Signed-in member opens a team profile

- **GIVEN** a signed-in member
- **WHEN** they open `/teams/<uid>`
- **THEN** the browser sends one `POST /v1/teams/<uid>/views`
- **AND** a re-render of the same page, including the development Strict Mode double effect, sends no second request

#### Scenario: Member moves to another team in the same tab

- **GIVEN** a signed-in member on one team's profile
- **WHEN** they open another team's profile without reloading
- **THEN** the browser sends one view for the second team

#### Scenario: Signed-out visitor

- **GIVEN** a visitor with no session
- **WHEN** they open `/teams/<uid>`
- **THEN** the browser sends one `POST /v1/teams/<uid>/views` with no token and the visitor id in `X-Visitor-Id`, creating the `plVisitorId` cookie if it is missing

#### Scenario: Signed-out visitor whose browser blocks cookies

- **GIVEN** a visitor with no session whose browser does not keep the `plVisitorId` cookie
- **WHEN** they open `/teams/<uid>`
- **THEN** the browser sends no view request and the page loads as before

#### Scenario: The view request fails

- **GIVEN** a signed-in member
- **WHEN** the view request fails (network error, 401, 404 or 5xx)
- **THEN** the page looks and works the same, shows no error, does not retry, and keeps the member signed in

### Requirement: Community affiliations on the team profile

The team profile page (`/teams/<uid>`) SHALL show the "Community Affiliations" section to every viewer, signed in or not, when the team has at least one community affiliation. Whether the team has membership sources SHALL NOT matter. Only a Directory Admin (`directory.admin.full`) SHALL see the section's Edit button, because the API keeps the stored list when anyone else saves (LAB-3763). When the team has no affiliations, only a Directory Admin SHALL see the section, with "No community affiliations." and Edit. No other form SHALL offer the field to a person who is not a Directory Admin (LAB-3766).

#### Scenario: Team lead who is not a Directory Admin

- **GIVEN** a team with community affiliations and a signed-in lead of that team who is not a Directory Admin
- **WHEN** they open the team's profile
- **THEN** they see the affiliations and no Edit button in the section

#### Scenario: Signed-out visitor or plain member

- **GIVEN** a team with community affiliations and no membership sources
- **WHEN** a signed-out visitor or a member outside the team opens the team's profile
- **THEN** they see the affiliations and no Edit button in the section

#### Scenario: Directory Admin edits the affiliations

- **GIVEN** a signed-in Directory Admin on a team's profile
- **WHEN** they choose Edit in the section, change the list and save
- **THEN** the page saves the new list and leaves edit mode

#### Scenario: Team with no affiliations

- **GIVEN** a team with no community affiliations
- **WHEN** a team lead who is not a Directory Admin, a member or a signed-out visitor opens the team's profile
- **THEN** the page shows no Community Affiliations section
- **AND** a Directory Admin sees the section with "No community affiliations." and Edit

### Requirement: Edit form lists load only for viewers who may edit

On the team profile page the full member list and the six option lists of the edit forms (membership sources, community affiliations, funding stages, industry tags, technologies, focus areas) SHALL be requested only for a viewer who may edit the team: its lead, its Team Admin or a Directory Admin (LAB-3830). Any other viewer, signed in or not, SHALL cause no such request. For a viewer who may edit, the lists SHALL be requested with the page, so a form usually opens with them ready. A form opened before its list arrived SHALL open at once and SHALL say "Loading members…" or "Loading options…" in the empty list, and SHALL offer the entries when they arrive.

#### Scenario: Visitor or plain member

- **WHEN** a signed-out visitor, or a member who may not edit the team, opens the team's profile
- **THEN** the page requests neither the member list nor the option lists

#### Scenario: Form opened early

- **GIVEN** a team lead whose lists are still loading
- **WHEN** they choose Add New and open the member picker
- **THEN** it says "Loading members…", and shows the members when they arrive

### Requirement: Team profile saves do not send the investor profile

A save from a team profile form that uses the shared team save SHALL NOT send `investorProfile`. The investor profile SHALL change only from the fund details form, which uses the team investor-profile update. A team lead SHALL be able to save the other team fields when the team has an investor profile.

#### Scenario: Team lead saves team details

- **GIVEN** a team with an investor profile and a signed-in lead of that team
- **WHEN** the lead edits the team details and saves
- **THEN** the save request has no `investorProfile`
- **AND** the other edited fields are saved

#### Scenario: Team lead saves another team profile section

- **GIVEN** a team with an investor profile and a signed-in lead of that team
- **WHEN** the lead saves contact details, members, tags, or focus areas
- **THEN** the save request has no `investorProfile`

### Requirement: What a Team Admin may do on the team page

A person SHALL have one role on a team: Member, Team Admin or Team Lead (LAB-3816). The frontend SHALL ask one helper for a right on a team (`hasTeamRight`), with the backend's names. `editTeam`, `manageMembers`, `manageAttendance`, `manageJobs` and `giveTeamAdmin` (make an ordinary or a new member a Team Admin, by hand or by approving a request) SHALL be open to a lead, a Team Admin of that team and a Directory Admin. `changeRoles` and `setApplicantEmail` SHALL be open to a lead and a Directory Admin only. A Team Admin SHALL get no other lead access: no applicants, no suggested candidates and no Settings > Manage Teams. The right SHALL hold only for the team the mark is on.

The teams a person administers come from `adminTeams` in the signed-in user's data, and the app SHALL keep them up to date with `leadingTeams` on its regular user check. A missing `adminTeams` SHALL mean none.

#### Scenario: Team Admin opens the team page

- **GIVEN** a signed-in Team Admin of Acme
- **WHEN** they open Acme's profile
- **THEN** they can edit the team details, contact details, focus areas, fund details and projects, add and invite members, and add events

#### Scenario: Team Admin of another team

- **GIVEN** a signed-in Team Admin of Lighthouse who is not on Acme
- **WHEN** they open Acme's profile
- **THEN** they see it with no edit controls

#### Scenario: Application address is for leads

- **GIVEN** Acme has a job referral address and a signed-in Team Admin
- **WHEN** they open and save the contact details
- **THEN** neither the section nor the form shows the address
- **AND** the save request does not have `jobReferEmail`

#### Scenario: Team Admin opens Manage Teams

- **GIVEN** a signed-in Team Admin who leads no team
- **WHEN** they open the settings, or `/settings/teams` from a link
- **THEN** there is no "Manage Teams" item, and the link takes them to the home page, as for a member

### Requirement: Team saves leave out fields the viewer did not set

A team form SHALL send `jobReferEmail` only when the viewer changed the address (LAB-3818). This holds for every section of the team page, for Settings > Manage Teams and for the form that adds a team. A cleared address SHALL be sent as an empty value. No form SHALL send `jobReferCcEmails`, which no form shows.

The "Is your organization, company, or team friends of PL?" switch SHALL be shown to a Directory Admin only, in Settings > Manage Teams and in the form that adds a team. For anyone else the save SHALL have no `plnFriend`.

#### Scenario: Lead saves another field

- **GIVEN** a team with a job referral address and a signed-in lead
- **WHEN** the lead saves a new description
- **THEN** the save request has no `jobReferEmail`

#### Scenario: Team changes while the form is open

- **GIVEN** a lead has Contact Details open, and the page reads the team again with another job referral address
- **WHEN** the lead changes only the contact method and saves
- **THEN** the save request has no `jobReferEmail`

#### Scenario: Lead clears the address

- **WHEN** the lead empties the job referral address and saves
- **THEN** the save request has an empty `jobReferEmail`

#### Scenario: Lead of a team marked as a friend of PL

- **WHEN** its lead saves the team in Settings > Manage Teams
- **THEN** the form has no switch, and the save request has no `plnFriend`

### Requirement: Choosing a member's role on the team

Edit member and add member on the team page, and the member list and the add members dialog in Settings > Manage Teams, SHALL have a "Team role" dropdown in place of the Team Lead switch. It SHALL offer "Member" ("Is listed on the team. Can't edit it."), "Team Admin" ("Edits the team page, members, events and jobs, and approves edit requests.") and "Team Lead" ("Leads the team. Also sees applicants and candidates."). A Team Admin SHALL get only "Member" and "Team Admin" in it. A member added without a choice SHALL be a Member. In Manage Teams the dropdown SHALL be off for a member who is not verified. The add members dialog SHALL call the free text beside the dropdown the job title, which starts as "Contributor".

The save SHALL send both marks (`teamLead`, `teamAdmin`) only on the row whose role was edited or added. Every other row SHALL go without a change, so a stored role is not lost.

#### Scenario: Lead makes a member a Team Admin

- **GIVEN** a lead of Acme edits an ordinary member
- **WHEN** they choose "Team Admin" and save
- **THEN** that member's row is sent with `teamAdmin` true and `teamLead` false
- **AND** no other row is marked as changed

#### Scenario: Team Admin edits a member

- **GIVEN** a signed-in Team Admin of Acme
- **WHEN** they edit an ordinary member
- **THEN** the dropdown offers "Member" and "Team Admin", with "Only a team lead or a directory admin can make a Team Lead."
- **AND** they can remove the member

#### Scenario: The role is taken away while the edit form is open

- **GIVEN** a Team Admin of Acme has the edit form of an ordinary member open
- **WHEN** they lose the role and the page reads their rights again
- **THEN** the dropdown is locked, with "Only a team lead or a directory admin can change roles."

#### Scenario: Team Admin adds a member

- **GIVEN** a signed-in Team Admin of Acme
- **WHEN** they add a member
- **THEN** the dropdown offers "Member" and "Team Admin", and the person is added with the chosen role

#### Scenario: Leads and Team Admins are not for a Team Admin to edit

- **GIVEN** a signed-in Team Admin of Acme
- **WHEN** they read the member list
- **THEN** a lead, another Team Admin and their own row have no edit control, so no "Remove Team Member"

#### Scenario: The backend does not know the Team Admin role

- **GIVEN** the team's member rows come without `teamAdmin`
- **WHEN** a lead opens the dropdown and saves
- **THEN** it offers "Member" and "Team Lead" only
- **AND** the save request does not have `teamAdmin`

### Requirement: Who sees the Team Admin mark

A member row on the team page, in Members and in the list of all members, SHALL say a lead's and a Team Admin's role in a badge. "Team Lead" SHALL show to every viewer, signed in or not (LAB-3832), beside the flag on the photo, and a screen reader SHALL hear it once. "Team Admin" SHALL show to every signed-in viewer, on this team or not (LAB-3742). A signed-out visitor SHALL NOT see it. For a signed-in viewer the badge SHALL be in the page's first HTML, so the rows do not move when the page has loaded.

#### Scenario: Visitor opens the team page

- **GIVEN** Acme has a Team Admin
- **WHEN** a signed-out visitor opens Acme's profile
- **THEN** no row reads "Team Admin"
- **AND** the row of a lead of Acme reads "Team Lead"

#### Scenario: Signed-in member opens the team page

- **GIVEN** Acme has a Team Admin
- **WHEN** an ordinary member of Acme, or a member of another team, opens Acme's profile
- **THEN** the Team Admin's row reads "Team Admin", in Members and in the list of all members
- **AND** the viewer gets no new edit control from it

### Requirement: The default job title is not shown on member rows

A member row on the team page SHALL NOT show the job title when it is only the default "Contributor", in any case and with spaces around it (LAB-3831). Any other title SHALL show. The stored title, the edit and add member forms and other pages SHALL stay as they are.

#### Scenario: Default and real titles

- **GIVEN** Acme has a member with the title "Contributor" and one with "Core Contributor"
- **WHEN** anyone opens Acme's profile
- **THEN** the first row shows no job title and the second shows "Core Contributor"

### Requirement: A refused team save says why

When the API refuses a team save with 403 or 409, the app SHALL show the API's message. After a 403 on the team page it SHALL read the viewer's user info again, so controls that their role no longer opens go. After a 409, and after a 403 to a save of members on the team page, it SHALL also load the member list again. Add member and Manage Teams SHALL stay open with the person's unsaved choices, so the next save is against the current list. Edit member SHALL close when, in the list that loaded again, the member is no longer on the team or has a role that the viewer may not edit. It SHALL NOT open again by itself.

#### Scenario: The edited member left in the meantime

- **GIVEN** a lead edits a member while somebody else removes that member from the team
- **WHEN** they save and the API answers 409
- **THEN** the API's message shows, the form closes and the list no longer has that member

#### Scenario: The edited member became a Team Admin in the meantime

- **GIVEN** a Team Admin of Acme edits an ordinary member while somebody else makes that member a Team Admin
- **WHEN** they choose "Team Admin", save, and the API answers 409
- **THEN** the API's message shows, the form closes and the member's row reads "Team Admin"

#### Scenario: The removed member became a Team Admin in the meantime

- **GIVEN** a Team Admin of Acme removes an ordinary member while somebody else makes that member a Team Admin
- **WHEN** the API answers 403
- **THEN** the API's message shows, the form closes and the member's row reads "Team Admin"

#### Scenario: The members changed while Manage Teams was open

- **GIVEN** a lead changes the roles of two members in Manage Teams while somebody else removes one of them
- **WHEN** they save and the API answers 409
- **THEN** the API's message shows and the page stays open with the current members and the other role change
- **AND** the next save sends the current members with that one change

### Requirement: A member may ask for edit access

A current member of the team with the status APPROVED or VERIFIED and without edit rights SHALL see these edit controls (LAB-3817): Edit in the header, Edit in Contact Details, Edit in Focus Areas, Add New, and the pencil on the rows that a Team Admin may edit. Each SHALL open the edit access dialog and no form. Other edit controls SHALL stay hidden for them: fund details, the "Add ..." pills, Invite team member, and a section that is hidden while it is empty.

The controls SHALL show only after `GET /v1/teams/{uid}/admin-requests/mine` answers that the member can ask, has asked, can ask again later, or already edits. The app SHALL ask it again when the window gets the focus. The app SHALL NOT ask it for a visitor, a person who is not on the team, a member with another status, a Team Admin, a lead or a Directory Admin. While it loads, when it fails, and when the backend does not have it (404), the page SHALL be as it is for a visitor.

The dialog SHALL say who can edit, and name the reviewers that the API gives, each with the badge "Team Lead" or "Team Admin", or say "This team has no lead or admin yet." and that a directory admin reviews. The texts SHALL say "team lead", "team admin" or "team lead or team admin", by who is among the reviewers. A reviewer without a role SHALL count as a lead, and one without a name SHALL be left out of the list. When it closes, the focus SHALL go back to the pressed control. The pencil on a member's row SHALL have the accessible name "Edit {name}".

After sending, the dialog SHALL close, a toast SHALL say who reviews, and the header SHALL show "Edit access requested". When the API says that the member is a Team Admin and the page does not know it yet, the app SHALL read the member's user info again, once for each such answer, with no sign-out. Until that info is there the edit controls SHALL stay (LAB-3833), and a press SHALL read it again and say "You can already edit {team}. Reload the page to start."

#### Scenario: Role given while the page is open

- **GIVEN** a member has the team page open in a second window and a lead makes them a Team Admin
- **WHEN** they click into their window
- **THEN** the page gets the Team Admin's controls without a reload

#### Scenario: Member asks for access

- **GIVEN** a signed-in, approved member of Acme, which has a lead and no Team Admin
- **WHEN** they press Edit and then "Request edit access"
- **THEN** the toast says "Request sent. A team lead will review it." and the header says "Edit access requested"
- **AND** the next press of an edit control opens the dialog with "Waiting for a team lead to approve your request." and no button to ask

#### Scenario: A team with a Team Admin and no lead

- **GIVEN** a signed-in, approved member of Acme, which has a Team Admin and no lead
- **WHEN** they press Edit
- **THEN** the dialog names the Team Admin and says "A team admin needs to approve your request."

#### Scenario: Asking again too soon

- **GIVEN** the member's request was declined less than 24 hours ago
- **WHEN** they press an edit control
- **THEN** the dialog says when they can ask again, and has no button to ask

#### Scenario: Request sent from another tab

- **GIVEN** the dialog is open and the member has already asked in another tab
- **WHEN** they press "Request edit access"
- **THEN** the dialog stays open and shows that the request waits

### Requirement: Reviewing edit access requests

The people who review the team's requests SHALL see "Edit access requests" above Members: a photo, a name, a role, "On the team since {month year}" only when the API gives the date, a caution, Decline and Make Team Admin. The API decides who reviews: the leads and the Team Admins, or a Directory Admin while the team has neither. When it refuses an answer with 403, the block SHALL go and the app SHALL read the viewer's user info again. With no open request, and for anyone the API refuses, the block SHALL NOT show. Under the last request, once for the block, it SHALL say "A Team Admin can edit the team's profile and members, and approve edit requests." A block that shows only a message about a request SHALL NOT have this line.

After an answer the request SHALL leave the block and a toast SHALL say the result. After an approval the member list SHALL load again. When somebody else answered first (409), the block SHALL say who and how. A failure to load the member list again SHALL NOT read as a failed answer.

#### Scenario: Lead approves

- **GIVEN** Mia asked for access to Acme
- **WHEN** Acme's lead presses "Make Team Admin"
- **THEN** the request goes, the toast says that Mia is now a Team Admin, and her row has the "Team Admin" badge

#### Scenario: Team Admin approves

- **GIVEN** Mia asked for access to Acme, which has a lead
- **WHEN** a Team Admin of Acme opens the page
- **THEN** they see the request and can approve or decline it as the lead can

#### Scenario: Another reviewer was faster

- **GIVEN** two reviewers have the page open and one declines the request
- **WHEN** the other presses "Make Team Admin"
- **THEN** the block says who declined it, and the request has no buttons

### Requirement: Edit access request from a link

`/teams/{uid}?accessRequest={request uid}` SHALL go to that request. A signed-out visitor SHALL go to sign-in and come back to the same link. An answered request SHALL show who answered and how, a closed one "This request is no longer open.", and an unknown one, or a value that is not a request uid, "This request was not found." A person who may not review SHALL see "You can’t review requests of this team." The parameter SHALL stay in the address.

#### Scenario: Reviewer opens the email's link

- **GIVEN** an open request and a signed-in lead of Acme
- **WHEN** they open the link
- **THEN** the page scrolls to that request

#### Scenario: The request is already answered

- **GIVEN** Omar approved Mia's request
- **WHEN** another lead opens the link
- **THEN** the block says "Omar approved Mia's request."

### Requirement: Edit access analytics

The app SHALL send `team-admin-request-sent`, `team-admin-request-approved` and `team-admin-request-declined`, each only after the API accepted it. Beside the signed-in user, which every event has, the only property SHALL be the team uid.

#### Scenario: Lead declines a request

- **GIVEN** an open request
- **WHEN** a lead presses Decline and the API accepts it
- **THEN** one `team-admin-request-declined` goes with the team uid, and nothing about the member who asked
