# projects Specification

## Purpose

How the projects directory listing at `/projects` loads (its page skeleton and a filter change), which projects it lists by status, lays out Grid and List, and shows its filters on phones and tablets. Also how a project's save shows on its page and edit form, and how a project with a null list opens.

## Requirements

### Requirement: Projects filter loading

The server renders the projects list from the URL, so a filter change (a filter in the panel, Clear All, the search or the sort) pushes the URL. Clear All SHALL push it once with no extra refresh, as every other change does, so it sends one list request (LAB-3672). From the push until the server's list for that URL arrives, the page SHALL keep the old projects (and the empty result) on screen at half opacity, from 100ms after the push, with the global progress bar. The toolbar and the filter panel SHALL stay on screen and usable, and the route's page skeleton SHALL NOT show. When the list has not arrived 400ms after the push, a skeleton SHALL stand in for the cards until it arrives: tiles in the cards' grid at a card's size in Grid, rows at a row's height in List, fading in over the dimmed cards and out over the new ones. A newer push SHALL wait 400ms from itself. Back or Forward SHALL end the dim. The values are shared with Members and Teams. Under reduced motion nothing fades, and the 400ms wait still applies (LAB-3653).

#### Scenario: Fast list

- **GIVEN** a visitor on `/projects`
- **WHEN** they turn on "Projects Raising Funds" and the list arrives within 400ms
- **THEN** the old cards dim until it arrives, then the new cards show, and no skeleton shows

#### Scenario: Slow list

- **GIVEN** a visitor on `/projects` on a slow connection
- **WHEN** they pick a tag
- **THEN** the old cards dim, the skeleton fades in over them 400ms after the push, and the new cards show when the list arrives

### Requirement: Projects picks made while the list loads

Until the server's list for a push arrives, the filter panel and the toolbar SHALL show the filters of that push and build the next change on them, so a filter, the sort, the search or the view picked meanwhile keeps every earlier pick. Back, Forward, or a link that lands before the push (such as the navbar's Projects) SHALL show the filters of the URL on screen again (LAB-3651).

#### Scenario: Second focus area while the first loads

- **GIVEN** a visitor on `/projects` on a slow connection
- **WHEN** they tick "Digital Human Rights", and tick "Economies & Governance" before that list arrives
- **THEN** both stay ticked, and the URL and the list that arrives are for both

#### Scenario: Navbar link while a pick loads

- **GIVEN** a visitor on `/projects` who ticked a focus area whose list is still loading
- **WHEN** they click Projects in the navbar
- **THEN** the page shows `/projects` with no focus area ticked and the list not dimmed, and their next pick does not bring the dropped one back

### Requirement: Projects Grid and List

The Grid/List toggle SHALL switch the layout at once, before the server's render for the new URL arrives, and SHALL NOT dim the list. The old layout SHALL fade out over 150ms on top of the new one; under reduced motion the layout SHALL switch with no fade. The toggle has no sliding pill: LAB-3648's pill is not on `develop` (LAB-3653). A `viewType` that is not `List View` (missing, or a value that is not an option, such as `list`) SHALL show the grid: the cards, the skeleton and the toggle alike. The rail's toggles and focus-area chevrons SHALL NOT animate under reduced motion.

#### Scenario: Grid to List

- **GIVEN** a visitor on `/projects` in Grid
- **WHEN** they press List
- **THEN** the List button is selected and the rows show at once, with the grid fading out over them, and the URL gets `viewType=List View`

### Requirement: Projects page skeleton

The projects page SHALL have one skeleton, shaped like the page, and use it in three places: the route's loading screen, the slow filter change, and the next page on scroll. On the loading screen it SHALL show the toolbar (the title row and the Filters bar below 1024px), the results in the cards' own grid or list (the URL's view) with a first page of tiles, and the filter rail with each control of the flat rail in its place. The cards and the skeleton SHALL share one layout for the grid and the list. Each grid tile SHALL be a project card's size (167.5 × 173px, 289 × 285px from 1024px) and each list tile a row's height (158px, 112px from 768px). List rows, real and skeleton, SHALL sit 16px in from the list's sides below 1024px, and full width from 1024px. While the next page loads, six of the same tiles SHALL sit in the cards' grid or list below the cards. When the cards land nothing SHALL move: the tiles SHALL be within 2px of the real cards. The shimmer is the shared skeleton sweep (design-system) (LAB-3658).

#### Scenario: First load on a slow connection

- **GIVEN** a visitor opening `/projects?viewType=List View` on a slow connection
- **WHEN** the page is still loading
- **THEN** the toolbar, the filter rail and project rows show where the page will be, and the rows replace the tiles without moving

### Requirement: Projects filters on phones and tablets

Below 1024px the page SHALL have the title row, with the Grid and List toggle, then the Filters bar of Teams and Members: "Filters (n)" and the sort, stuck under the site header (LAB-3822). Its Filters button SHALL open the projects filters in the shared mobile filter sheet, with its backdrop, motion and page scroll lock (a centred dialog from 768px). The sheet SHALL have one footer, its own: "Clear filters" SHALL clear every filter as the panel's Clear did, with the same analytics, and "Apply filters" SHALL send the show-results event the panel's "View" sent and close the sheet. The panel inside the sheet SHALL have no footer and no scroller of its own; the sheet scrolls. Filter changes inside the sheet SHALL keep it open; "Apply filters", the ✕, the backdrop, Escape and a swipe down SHALL close it. From 1024px the filter rail is unchanged (LAB-3653).

#### Scenario: Filtering in the sheet

- **GIVEN** a visitor on a phone with the projects filter sheet open
- **WHEN** they turn on "New Projects"
- **THEN** the sheet stays open while the list behind it dims and reloads, and "Apply filters" closes it

### Requirement: Projects list requests

Each time the list shows, on load, on coming back to `/projects` (Back included) or after a filter change, it SHALL start from the server's page 1 for that render, never from a list cached earlier, and the browser SHALL NOT fetch page 1 again. The browser SHALL fetch only the next page, one per scroll to the bottom. A refresh or a refocused tab SHALL keep the pages already loaded, and an idle page SHALL make no requests (LAB-3659).

#### Scenario: Idle page

- **GIVEN** a signed-out visitor on `/projects`
- **WHEN** they leave the page open for a minute
- **THEN** the page sends no list request and no page refresh

#### Scenario: Back to the list after a change

- **GIVEN** a member who scrolled `/projects` to page 2 and then deleted a project
- **WHEN** they are sent back to `/projects`
- **THEN** the list shows the server's new page 1, without the deleted project, and the browser fetches nothing for it

#### Scenario: Scroll

- **GIVEN** a visitor on `/projects` with more than one page of projects
- **WHEN** they scroll to the bottom of the list
- **THEN** the browser fetches page 2 once and its projects show below the first page

### Requirement: Projects applied filters bar

The projects list SHALL be headed by the applied filters bar of the design-system spec: "46 projects", then one chip per filter, in this order: the collections a link sets ("Teams: Startups", "Members: Founders"), the search, New projects, Inactive projects, focus areas, Raising funds, the maintaining team, tags. A collection the API does not know is no filter. The team's chip SHALL hold the team's name, or "Maintained by one team" while the name is not known, never its uid; the panel and the list SHALL share one request for it. The panel's badge and the phone's "Filters (n)" SHALL count the same filters as the chips.

Removing a chip and every Clear (the bar's, the panel's, the sheet's, and "clear all the criteria" on an empty result) SHALL be one push and one list request, built on the URL last asked for, so two quick presses both hold. Every Clear SHALL remove every filter, the collections too, and keep the sort and the view; with nothing to clear it SHALL ask for nothing. The chips SHALL change at the press; the count stays, dimmed, until the new list lands. `isRecent=false` and `funding=false` in a link SHALL mean off, in the list and in the panel; any other value SHALL mean on. The panel's search field SHALL follow the search: it empties at the press of the search chip or a Clear, and shows the search of the URL after Back and Forward. Text typed while a list loads SHALL stay (LAB-3822).

#### Scenario: A link from a team collection

- **GIVEN** a visitor on `/projects?teamCollection=startups&sort=Name,desc`
- **THEN** the bar has the chip "Teams: Startups" and the panel's badge is 1
- **WHEN** they press Clear All in the panel
- **THEN** every active project is listed, still sorted Z-A

#### Scenario: Back while a removal loads

- **GIVEN** a visitor on `/projects?tags=AI,DeFi` who has just removed "AI"
- **WHEN** they press Back before the new list lands
- **THEN** the chips and the count are those of the list on screen, not dimmed

### Requirement: Active projects by default

`/projects` SHALL list only active projects, for every viewer. The total, the tag options and the focus-area counts SHALL cover the same projects as the list, on the first page and on every page loaded on scroll (LAB-3709).

#### Scenario: Default view

- **GIVEN** one active and one inactive project
- **WHEN** a signed-out visitor opens `/projects`
- **THEN** only the active project is listed, and the total is 1

### Requirement: Inactive projects view

The filter panel SHALL have an "Inactive projects only" toggle under "New Projects", for every viewer. On, the page SHALL list only inactive projects and the URL SHALL have `status=inactive`. It SHALL work together with the search, the sort and every other filter, count as one applied filter on the panel and the phone's Filters button, and be reset by the panel's clear. Any other `status` in the URL SHALL show the active projects, with the toggle off (LAB-3709).

#### Scenario: Turn the view on

- **GIVEN** a visitor on `/projects?tags=AI`
- **WHEN** they turn on "Inactive projects only"
- **THEN** the URL has `tags=AI` and `status=inactive`, only inactive projects with that tag are listed, and two filters are counted

#### Scenario: Open a shared link and scroll

- **GIVEN** more than one page of inactive projects
- **WHEN** a visitor opens `/projects?status=inactive` and scrolls to the bottom
- **THEN** the next page also has only inactive projects

#### Scenario: Clear

- **GIVEN** a visitor on `/projects?status=inactive`
- **WHEN** they clear the filters
- **THEN** the active projects are listed and the toggle is off

### Requirement: Project saves show at once

After a project save (the edit form, the description or the README), the first load of the project page and of the edit form SHALL show the saved values, for the member who saved and for other visitors. The save SHALL expire the cached project before the page moves on. A cache that cannot be cleared SHALL NOT show the save as failed (LAB-3772).

#### Scenario: Update Project

- **GIVEN** a member on a project's edit form
- **WHEN** they change the tagline and press "Update Project"
- **THEN** the project page opens with the new tagline, and the edit form shows it when they open it again

#### Scenario: README save

- **GIVEN** a member on the page of a project with no README
- **WHEN** they save a README
- **THEN** the first reload of the page shows it, for them and for other visitors

### Requirement: Description and README saves keep the other fields

A description or README save on the project page SHALL change only that field. Every other field SHALL stay as it is in the API at the time of the save, not as the page loaded it. When the save fails, or the latest project cannot be read, nothing SHALL be written and the page SHALL show an error (LAB-3772).

#### Scenario: Another tab saved first

- **GIVEN** a project page open in tab A
- **WHEN** the tagline is changed and saved in tab B, and then the README is saved in tab A
- **THEN** the project has the new tagline and the new README

#### Scenario: Two saves with no reload

- **GIVEN** a member on a project page
- **WHEN** they save the description and then the README, with no reload between
- **THEN** both new texts stay

### Requirement: Project with a null list

A project whose KPIs, links, tags, contributing teams or contributors are null or missing SHALL open on the project page and in the edit form, and SHALL look the same as with an empty list (LAB-3773).

#### Scenario: No KPIs saved

- **GIVEN** a project whose KPIs are null in the API
- **WHEN** a visitor opens its page
- **THEN** the page shows the project without a KPIs section
