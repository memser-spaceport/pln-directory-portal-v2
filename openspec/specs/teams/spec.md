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

### Requirement: Impact order by default

The sort dropdown (toolbar on wide screens, mobile Filters bar below) SHALL offer Impact, A-Z (Ascending) and Z-A (Descending), in that order; there SHALL be no Default option. With no `sort` param, or the old `sort=Name,default`, the list SHALL be in Impact order and Impact SHALL show as selected. Every `/v1/teams-search` request for the Teams list (the server-rendered first page and the browser's pages) SHALL send `sort=impact:desc` in that case, and the URL's `Field,dir` lowercased as `field:dir` otherwise, so `sort=Name,asc|desc` links keep working. The server page and the browser SHALL build the same query, so the server page stays the list's key. Choosing Impact SHALL remove the `sort` param; choosing A-Z or Z-A SHALL set `Name,asc` or `Name,desc`. The Teams list SHALL never ask for the priority order. Other callers of `/v1/teams-search` (the homepage counts, the following count, the focus area counts) SHALL NOT change.

#### Scenario: Default order

- **GIVEN** a viewer opens `/teams` with no `sort` param
- **WHEN** the list loads
- **THEN** the dropdown shows Impact and the list request carries `sort=impact:desc`

#### Scenario: Old Default link

- **GIVEN** a viewer opens `/teams?sort=Name,default`
- **WHEN** the list loads
- **THEN** the dropdown shows Impact and the list request carries `sort=impact:desc`, not the priority order

#### Scenario: Back to Impact

- **GIVEN** the URL has `sort=Name,desc`
- **WHEN** the viewer chooses Impact
- **THEN** the `sort` param is removed and the list returns to Impact order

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

The "Missing from your team profile" card and its button SHALL show only to a viewer who may edit the team: its leads and directory admins, the same rule as `?edit=profile`. Other team members SHALL see the viewers with no card.

#### Scenario: Team member who is not a lead

- **GIVEN** a signed-in member of Acme who does not lead it, and something is missing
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

`/teams/{uid}?edit=profile` SHALL open the team's main edit form for the team's leads and directory admins. A signed-out visitor SHALL go to sign-in and come back to the edit form with the same `utm_*` parameters. Anyone else SHALL see the normal profile. Once handled, `edit` SHALL leave the address (the `utm_*` parameters stay), so a reload shows the normal profile. This SHALL NOT depend on the viewers page flag.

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

- **GIVEN** a signed-in member who is not a lead of Acme and not an admin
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
