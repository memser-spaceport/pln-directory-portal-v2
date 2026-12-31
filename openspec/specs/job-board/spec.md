# job-board Specification

> Seeded from code on 2026-10-09 (develop at f76315f10); correct me.
> This file describes the job board as the code behaves now. It is a hint for agents: when it and the code disagree, the code wins.

## Purpose

The job board at `/jobs` lists open roles across the Protocol Labs network, grouped by team. Members save roles, filter to their saved roles, and apply in-app where the hiring team accepts it.

## Requirements

### Requirement: Role permalink page

The system SHALL serve each open role at `/jobs/openings/<uid>` as a public page with the role, its team, and JobPosting structured data. The canonical URL of the page SHALL be the permalink itself.

#### Scenario: Open a known role

- **GIVEN** a role with uid `R` is open on the board
- **WHEN** a visitor opens `/jobs/openings/R`
- **THEN** the page shows the role and its team
- **AND** the page has a `application/ld+json` JobPosting script and a canonical URL of `/jobs/openings/R`

#### Scenario: Open an unknown or removed role

- **GIVEN** no open role has uid `X`
- **WHEN** a visitor opens `/jobs/openings/X`
- **THEN** the system answers with the Next.js not-found page

### Requirement: Legacy detail links on the board

The board SHALL accept `?job=<uid>` on `/jobs`. The link preview metadata SHALL describe that role, with the role permalink as canonical. If the uid does not resolve, the board SHALL use its own listing metadata.

#### Scenario: Shared board link with a job param

- **GIVEN** a role with uid `R` is open
- **WHEN** a crawler fetches `/jobs?job=R`
- **THEN** the page title is `<role title> at <team name> (<location>) | Protocol Labs Jobs`, with the location part left out when the role has none
- **AND** the canonical URL is `/jobs/openings/R`

### Requirement: The board's own title and badge after a role link

The tab SHALL have the role's title only while `job` is in the address of a page opened from a role link. When the role closes, or the flow goes on from the description, `job` leaves the address and the tab SHALL have the board's title, also after Back to that history entry (LAB-3838). The applied-filters badge and the Clear Filters button SHALL count the board's filters only: not `job`, `ref`, the utm params or the sort.

#### Scenario: Closed role link

- **GIVEN** a visitor opened `/jobs?job=R`
- **WHEN** they close the role's drawer
- **THEN** the tab title is "Protocol Labs Jobs | LabOS" and the badge shows no number

#### Scenario: Link with utm params

- **WHEN** a visitor opens `/jobs?utm_source=x&utm_medium=y`
- **THEN** the badge shows no number

### Requirement: One seniority level, two forms in a job alert

The board SHALL treat a seniority label ("Senior") and the value roles have ("Senior (L4)") as the same filter when it compares the address with the member's job alert (LAB-3838). The message that the filters differ from the job alert SHALL NOT show when only this form is different.

#### Scenario: Old link, present alert

- **GIVEN** a member whose job alert has the seniority "Senior (L4)"
- **WHEN** they open `/jobs?seniority=Senior`
- **THEN** the board does not say that the filters differ from the job alert

### Requirement: Share links carry the sharer's invite code

The share items on a role row (Share on LinkedIn, Share on X and Copy link, in the row menu and in a lead's ⋯ Share submenu) SHALL add the signed-in sharer's LAB-3396 invite code as `ref=<code>` after the existing UTM fields (LAB-3398). LinkedIn and X SHALL share `/jobs/openings/<uid>?utm_source=job_refer_share&utm_medium=<linkedin|x>&ref=<code>`. Copy link SHALL copy `/jobs?job=<uid>&utm_source=job_refer_share&utm_medium=copy_link&ref=<code>`. The menu SHALL read the code from `GET /v1/members/me/invite-link` only after it opens. While that first read runs, the three share items SHALL be disabled. A signed-out sharer SHALL cause no invite request, and the links SHALL stay without `ref`. After a failed read, the items SHALL be enabled and the links SHALL stay without `ref`. The menu text and the Refer flow SHALL not change. The change SHALL add no analytics events. The job pages SHALL ignore `ref` in what they show. They SHALL keep a valid `ref` as link type `job_share` for the next sign-up.

#### Scenario: Signed-in sharer with a code

- **GIVEN** a signed-in member whose invite code is `C`
- **WHEN** they press Copy link on role `R`
- **THEN** the clipboard gets `<site>/jobs?job=R&utm_source=job_refer_share&utm_medium=copy_link&ref=C`

#### Scenario: Fast press while the code loads

- **GIVEN** a signed-in member opens the share menu for the first time
- **WHEN** they press an item before the code read ends
- **THEN** the item is disabled, and nothing is shared or copied

#### Scenario: Signed-out sharer

- **WHEN** a signed-out visitor shares role `R` on LinkedIn
- **THEN** the app makes no invite request, and the shared link is `/jobs/openings/R?utm_source=job_refer_share&utm_medium=linkedin`

#### Scenario: The code read fails

- **WHEN** the invite link request fails
- **THEN** the share items are enabled, and the links have no `ref`

### Requirement: The board's list is small

The server render of `/jobs` SHALL carry, for each role, what the board's rows show and no description: the descriptions were 85% of a 1.58 MB page for 171 roles, and Googlebot reads only the first 2 MB of a page (LAB-3254). The server HTML SHALL still link every role on page 1 to `/jobs/openings/<uid>`. A role sent without its description SHALL say so (`descriptionOmitted`), and the role's drawer SHALL fetch the description by uid, showing "Loading the description…" until it lands and the usual empty state only when the role has none. The permalink page `/jobs/openings/<uid>` SHALL keep the full description and its `JobPosting` data.

`/api/jobs/list`, which the board reads in the browser, SHALL leave the descriptions out of every page in the same way, and SHALL send the description when it is asked for one role (`jobUid`). When the read of a description fails, the drawer SHALL say that it did not load, not that the team shared none. A row of the public list that also carries the viewer's submission, live or just marked inactive, SHALL have the submission's description, so the edit form opens with the current text.

A role row SHALL read its description before the drawer opens: when a mouse rests on it for 150 ms, on a mouse press and on keyboard focus, once per role. It SHALL NOT read it for rows that pass under the mouse while the list scrolls, nor for a touch, which may be a scroll.

#### Scenario: Crawler reads the board

- **WHEN** a crawler requests `/jobs`
- **THEN** the HTML holds no role's description, and links every role on page 1 to its permalink

#### Scenario: Drawer opened from a shared link

- **GIVEN** `/jobs?job=R` is opened before the board's own fetch has returned
- **WHEN** the drawer opens on role R from the server's page
- **THEN** it shows "Loading the description…" and then R's full description

#### Scenario: Drawer opened from a later page of the list

- **GIVEN** the viewer has scrolled to page 2 of the board, and the role's description is not read yet
- **WHEN** they open the role
- **THEN** the drawer shows "Loading the description…" and then the role's full description

#### Scenario: A description does not load

- **WHEN** the read of a role's description fails
- **THEN** the drawer says it could not load the description, and does not say the team shared none

#### Scenario: A role closed after the list loaded

- **GIVEN** a role in the list the viewer has open, which has since left the public board
- **WHEN** they open it
- **THEN** the drawer says "This job is not open for applications.", and does not say the team shared no description

#### Scenario: Edit a live role from the board

- **GIVEN** a viewer who may edit a live role
- **WHEN** they press Edit on its row
- **THEN** the form holds the role's current description

### Requirement: Old job board links

Links from the old Getro job board SHALL redirect permanently (308) to `/jobs`. These are `/jobs/companies/…`, `/jobs/jobs/…`, `/jobs/talent-network/…`, `/jobs/job-alerts/…` and `/jobs/cookie-policy`, and the same Getro links without the `/jobs` prefix (`/companies/…`). Role permalinks and the board's own pages SHALL NOT redirect.

#### Scenario: Getro role link

- **GIVEN** an indexed Getro URL such as `/jobs/companies/protocol-labs/jobs` or `/companies/toku-2/jobs/37650942-payroll-manager`
- **WHEN** a visitor or a crawler requests it
- **THEN** the response is a 308 redirect to `/jobs`

#### Scenario: The board's own pages are untouched

- **GIVEN** the board, a role permalink `/jobs/openings/R` or a team profile `/teams/T`
- **WHEN** a visitor requests it
- **THEN** it is served as before, with no redirect

### Requirement: Save a role

A signed-in member SHALL be able to save and unsave a role from its row. The bookmark SHALL change at once and SHALL revert if the server refuses. A signed-out visitor who presses Save SHALL go to sign-in and nothing is saved.

#### Scenario: Signed-out visitor presses Save

- **GIVEN** the visitor is not signed in
- **WHEN** the visitor presses the Save bookmark on a role row
- **THEN** the sign-in flow starts
- **AND** no save request is sent

#### Scenario: Member saves a role

- **GIVEN** a signed-in member and a role that is not saved
- **WHEN** the member presses Save
- **THEN** the bookmark shows as filled at once
- **AND** the client sends `POST /v1/job-openings/<uid>/save`
- **AND** on success a toast says "Saved." with a "View saved roles" link that turns on the Saved filter (`?saved=true`)

#### Scenario: Save request fails

- **GIVEN** a signed-in member presses Save or Unsave
- **WHEN** the server refuses the request
- **THEN** the bookmark goes back to its earlier state
- **AND** an error toast says "Could not save this role. Please try again." (or "Could not remove this role. Please try again." for Unsave)

### Requirement: Saved filter

The board SHALL show a "Saved" filter, with a count, to signed-in members only. When on, the board SHALL list only saved roles (server-side, `saved=true`). For a signed-out visitor the system SHALL ignore `saved=true` and show the full board.

#### Scenario: Signed-out visitor opens a saved-filter link

- **GIVEN** the visitor is not signed in
- **WHEN** the visitor opens `/jobs?saved=true`
- **THEN** the board lists all roles, not an error
- **AND** the "Saved" filter is not shown

#### Scenario: Saved filter shows when each role was saved

- **GIVEN** a signed-in member with the Saved filter on
- **WHEN** the board lists a saved role that the member has not applied to
- **THEN** the row time label reads "Saved <relative time>" (for example "Saved 3d ago") instead of the posting age

### Requirement: Team type, posted within and pay filters

The board's filter panel, on wide and narrow screens, SHALL offer three more filters, each kept in the URL under the API's own param names:

- **Team type** (`teamType=portfolio|network`): one choice of Any, Portfolio or Network, with counts from the `teamType` facet. Portfolio teams have the "PL Portfolio" affiliation.
- **Posted within** (`windowDays=7|30|90`): one choice of Any time, 7, 30 or 90 days, with the help text "Uses the date the team posted the role, or the date we first found it if the team didn't give one."
- **Pay** (`payMin`, `payCurrency`, `payPeriod`): a whole-number minimum with a currency and a period, whose options come from the search-only `payCurrency` and `payPeriod` facets, most common first. The three params SHALL be set together when an amount is applied and removed together when it is cleared. The section SHALL be hidden when there are no currencies and no pay filter is set.

Each SHALL count as one filter on the applied-filters badge, be removed by Clear All, and fire the filters-applied event with `filter_type` `team_type`, `posted_within` or `pay`. The board SHALL drop an invalid or partial value from the URL before calling the API, so a hand-edited link never puts the board on its error state. Job alerts SHALL NOT store these filters.

#### Scenario: Pay is set only as a whole

- **GIVEN** the pay filter with no amount
- **WHEN** the member picks a currency
- **THEN** the URL has no pay params
- **WHEN** the member enters 150000 and leaves the field
- **THEN** the URL has `payMin=150000`, `payCurrency` and `payPeriod` together

#### Scenario: A partial pay link

- **GIVEN** a link with `payMin=150000&payPeriod=year` and no currency
- **WHEN** the board loads
- **THEN** the board lists roles with no pay filter

### Requirement: Team type tag on the team card

A board team card SHALL show a small "Portfolio" or "Network" tag next to the team name, from `team.teamType`. A card whose team has no type SHALL show no tag.

#### Scenario: A team without a type

- **GIVEN** a team group whose team has no `teamType`, as on the For you groups
- **WHEN** its card renders
- **THEN** no tag shows next to the team name

### Requirement: Board group card

A group whose team has `boardGroup` (a source board listed under its host team, e.g. MetaMask under ConsenSys) SHALL show its own name as plain text, with no link to a team page, and SHALL show no team news chip. The card and the role detail pane SHALL NOT link a board group to its host team's page. The board SHALL key groups by team uid and board group, since a board group shares its host team's uid.

#### Scenario: MetaMask card

- **GIVEN** the board lists a MetaMask group under ConsenSys
- **WHEN** the card renders
- **THEN** "MetaMask" shows with a Network tag, without a team-page link or a news chip

### Requirement: Clear filters in the empty state

When the board matches no roles and a filter other than the sort is set, the empty state SHALL show a "Clear filters" button next to its job-alert prompt. It SHALL remove every board filter, as Clear All does, and fire the filters-cleared event.

#### Scenario: Only a team type filter is set

- **GIVEN** the board with only `teamType=portfolio` and no roles match
- **WHEN** the member presses "Clear filters"
- **THEN** the URL has no filter params and the full board shows

### Requirement: Applied state on a role row

A row for a role the member has applied to SHALL say so. "Applied" SHALL take priority over "Saved" in the row time label.

#### Scenario: Member has applied to a role

- **GIVEN** a signed-in member has applied to role `R`
- **WHEN** the board lists role `R`
- **THEN** the row time label reads "Applied <relative time>" (for example "Applied 2d ago"), also when the role is saved

### Requirement: Role facts on the card and detail pane

The role row and the job detail pane SHALL show only the facts the source stated (LAB-3515). The row meta SHALL read seniority, category, location, then pay. The pane meta SHALL read seniority, category, location, work mode, pay, then the equity note. A missing part SHALL leave no empty separator. A seniority of "Unknown", or no seniority, SHALL show nothing. Pay SHALL show the range with currency and period in compact form (`formatPay` in `utils/jobs.utils.ts`), and one amount when min equals max. The posting-age time label SHALL use the posted date, else the first-detected date, and SHALL not show when the role has neither. This rule SHALL not replace the "Applied" and "Saved" time labels, which keep their own dates.

#### Scenario: Role with pay

- **GIVEN** a role with pay 180000 to 220000 USD per year
- **WHEN** the board lists the role
- **THEN** the row meta ends with "$180K – $220K / year" after the location

#### Scenario: Currency without its own symbol

- **GIVEN** a role with pay 120000 to 150000 CHF per year
- **THEN** the pay reads "CHF 120K – 150K / year"

#### Scenario: Role without pay or seniority

- **GIVEN** a role with no pay and seniority "Unknown"
- **WHEN** the board lists the role or the pane opens it
- **THEN** the meta shows no pay part, no seniority and no empty separator

#### Scenario: Role without a posted date

- **GIVEN** a role with no posted date and a first-detected date
- **THEN** the time label uses the first-detected date
- **AND** a role with neither date shows no time label

### Requirement: Where Apply goes

Apply SHALL leave the site for the team's own posting when the team does not take in-app applications. For a team that is not Protocol Labs, Apply SHALL also leave the site when the viewer is signed out or not yet approved. Protocol Labs roles SHALL take applications in-app for every viewer who can reach Apply. A role with `isManual` true and no apply link SHALL stay in LabOS. A signed-out or not-yet-approved visitor on that role SHALL use the existing Job Board sign-up or sign-in path, then continue in-app. A role with `isManual` true and an apply link SHALL leave the site for that link for every visitor, including a signed-out visitor. It SHALL NOT start sign-up or the in-app flow.

#### Scenario: A form role has no posting

- **GIVEN** a role with `isManual` true and no apply link
- **AND** the visitor is signed out
- **WHEN** the visitor presses Apply
- **THEN** the Job Board sign-up or sign-in path opens
- **AND** the team's posting does not open

#### Scenario: A form role has a posting link

- **GIVEN** a role with `isManual` true and an apply link
- **AND** the visitor is signed out
- **WHEN** the visitor presses Apply
- **THEN** the apply link opens
- **AND** the Job Board sign-up path does not open

#### Scenario: Signed-out visitor applies to a non-Protocol Labs role

- **GIVEN** the visitor is not signed in
- **AND** the role belongs to a team that is not Protocol Labs and that takes in-app applications
- **WHEN** the visitor presses Apply
- **THEN** the role's own apply link (the team's posting) opens, not the in-app apply flow

### Requirement: The apply drawer leaves with the shared exit

When the apply flow closes (Back to roles, ✕, Escape, a sent application, or the account step handing off to sign-in), its drawer SHALL leave with the shared Drawer's exit: it slides out over 300ms ease-out while the page's dim fades (LAB-3673). While it leaves, the dim SHALL keep catching clicks and the drawer SHALL take no press, so a second click on "Back to roles" runs nothing and reaches nothing behind it. Each open SHALL be a new drawer: a role opened next, or the same one opened again while the last drawer leaves, SHALL show nothing typed or ticked in the last one. A closed drawer SHALL be gone at most 600ms after it closed. For a visitor who asks for reduced motion it SHALL be gone at once. The unsaved-edits hold and `?job=` SHALL work as before.

#### Scenario: Double click on Back to roles

- **GIVEN** the apply drawer open on a role's first step
- **WHEN** the member double-clicks "Back to roles"
- **THEN** the drawer slides out once, and nothing in the page header behind it is clicked

#### Scenario: Next role after a close

- **GIVEN** a signed-out visitor typed their name on the account step of role A and closed the drawer
- **WHEN** they open role B and go to its account step
- **THEN** the form is empty

### Requirement: Sign in after Apply keeps the Job Aspirant sign-up

Sign in from Apply SHALL carry the role in `applySignIn`. The sign-up route SHALL accept only a canonical `/jobs` or a matching `/jobs/openings/<uid>` return path. With in-app Apply on, it SHALL route a guest to `/jobs/openings/<uid>?applySignUp=<uid>`. For an in-app role, that page SHALL open the Job Board sign-up modal (`JobSignUpModal`: LinkedIn profile and Job search status) for that role, without a second Apply click or a data write. For an external-only role, it SHALL open the review step, as before. Submit SHALL resume the same role with `applyTo`, and the modal's Sign in SHALL carry `applySignIn` again. All other visitors SHALL see the general wizard.

Standard sign-in SHALL use the general wizard when there is no Apply marker. Apply sign-in SHALL clear the marker on success or failure, except for "Email not found". In that dialog, Sign up and Try another email SHALL keep the marker. The X button, Escape and a backdrop click SHALL remove only `applySignIn`.

#### Scenario: New email after Sign in from Apply

- **GIVEN** a guest who pressed Apply on a Protocol Labs role, on the board or a shared role link
- **WHEN** Sign in finds no account and the guest presses Sign up
- **THEN** the role page opens the Job Board sign-up modal for that role

#### Scenario: Existing account after Sign in from Apply

- **GIVEN** a guest who pressed Apply and chose Sign in with an existing account
- **WHEN** LabOS confirms the sign-in
- **THEN** the success callback removes `applySignIn` before it copies the query for navigation
- **AND** the page keeps the other Job Board query values and opens no drawer
- **AND** the user does not need to reload the page

### Requirement: The Job Board sign-up modal explains Candidates visibility

For a Job Aspirant, `JobSignUpModal` SHALL show “Shown on Candidates page” beside “Job search status”. Before the status choices, it SHALL show “The Candidates page isn’t public. Eligible founders, team leads, and recruiters at PL Portfolio teams can see your profile there.” The PL network startup path and other profile surfaces SHALL keep their existing copy (LAB-3795).

### Requirement: Suggestions response with or without contact and criteria fields

The Suggested tab SHALL load when the suggestions response carries `contactedAt` per person, a role-level `criteria` list and a role-level `criteriaPrompt` (string or null), and SHALL also load when it carries none of them. Any other field the page does not know SHALL still fail the read.

#### Scenario: Older response without the new fields

- **GIVEN** a lead of the team opens the Suggested tab of a live role
- **WHEN** the suggestions response has no `contactedAt` and no `criteria`
- **THEN** the tab lists the suggestions as before
- **AND** no "Edit AI criteria" action is shown

#### Scenario: Newer response with the new fields

- **GIVEN** a lead of the team opens the Suggested tab of a live role
- **WHEN** the response carries `contactedAt` for each person and a `criteria` list of `{ text, enabled }`
- **THEN** the tab lists the suggestions
- **AND** the tab offers "Edit AI criteria" under its note

#### Scenario: Criteria with labels and groups

- **WHEN** the role's `criteria` items and each person's `criteria` items carry an optional `label` and `group`
- **THEN** the tab loads, with or without them
- **AND** a `group` other than Skills, Experience, Seniority, Location or Other is read as Other, and the tab still loads
- **AND** any other unknown field on a criterion still fails the read

### Requirement: Grouped requirements with short labels

The "Edit criteria" modal and the "Why suggested" pane SHALL list the role's requirements under the headers Skills, Experience, Seniority, Location and Other, in that order, and SHALL hide a header with no requirements. Each requirement SHALL show its `label` with its full statement (`text`) under it in smaller grey text; a requirement without a label SHALL show its statement alone. When no requirement has a group, both SHALL list the requirements without headers. When only some have a group, the others SHALL be listed under Other. The statement SHALL stay the key a save names.

#### Scenario: Grouped requirements

- **GIVEN** a role's requirements carry the groups Skills, Location and Skills
- **WHEN** a lead opens "Edit criteria" or the "Why suggested" pane
- **THEN** the requirements show under "Skills" and then "Location", and no other header shows

#### Scenario: Label over statement

- **GIVEN** a requirement with label "Rust" and statement "Hands-on proficiency in Rust"
- **WHEN** a lead reads it in the modal or the pane
- **THEN** it reads "Rust" with "Hands-on proficiency in Rust" under it
- **AND** switching it off and saving sends "Hands-on proficiency in Rust" in `disabled`

#### Scenario: Older backend without labels or groups

- **GIVEN** the role's requirements carry no `label` and no `group`
- **WHEN** a lead opens the modal or the pane
- **THEN** the requirements show as one list without headers, each as its statement

### Requirement: List head on every tab

Above the tabs, the candidates list SHALL show the selected role's title as a heading and, under it, the first non-empty paragraph of the role's posting as plain text, cut to at most three lines. This SHALL show on the Applied, Interested and Suggested tabs. A role without a description SHALL show the title and no paragraph.

#### Scenario: Role with a description

- **GIVEN** the selected role's posting is `<p>Build <strong>consensus</strong>.</p><p>More.</p>`
- **WHEN** a lead opens any tab of the candidates page
- **THEN** the list head shows the role title as a heading
- **AND** under it "Build consensus." as plain text, at most three lines, with no markup

#### Scenario: Role without a description

- **GIVEN** the selected role has no posting description
- **WHEN** a lead opens the candidates page
- **THEN** the list head shows the role title and no paragraph

### Requirement: Match band badge

A suggestion's band SHALL show as a pill: "Strong match" with a green-to-blue-to-indigo gradient, "Good match" with a teal-green gradient, white text. It SHALL look the same as the badge in the suggested-candidates email.

#### Scenario: Two bands in the list

- **GIVEN** the Suggested tab lists a Strong match and a Good match
- **WHEN** the lead reads the list
- **THEN** each row shows its band as a gradient pill in its own tone

### Requirement: Suggested row

A row on the Suggested tab SHALL show three lines: the name, the person's role, and "N of M requirements". The count SHALL always read "N of M", also when the person meets all of them ("5 of 5"). When a lead of the team has contacted the person for this role, the count line SHALL end with "· Contacted <relative time>". The row SHALL show no Interested mark and no note; the pane shows both. Rows on the Applied and Interested tabs SHALL not change.

#### Scenario: Person who meets every requirement

- **GIVEN** a suggestion meets 5 of the role's 5 requirements
- **WHEN** the lead reads the Suggested tab
- **THEN** the row reads "5 of 5 requirements", not "All 5 requirements"

#### Scenario: Contacted person

- **GIVEN** a lead contacted a suggested member two days ago
- **WHEN** the lead reads the Suggested tab
- **THEN** the row reads "N of M requirements · Contacted 2d ago"

#### Scenario: Interested person

- **GIVEN** a suggested member said they are interested and wrote a note
- **WHEN** the lead reads the Suggested tab
- **THEN** the row shows no Interested mark and no note
- **AND** opening the row shows the Interested mark and the whole note in the pane

### Requirement: Why suggested title and network block

The "Why suggested" pane's title SHALL read "Why we suggested <first name>", using the first word of the member's name, or "Why we suggested them" when the name is blank. When the member said they are interested in the role or its team, the pane's body SHALL open with an "In the network" block reading "Pressed I'm interested on your team or this role", with the member's whole note under it when they wrote one. The block SHALL be absent when the member gave no such reason, and it SHALL not count towards "N of M requirements".

#### Scenario: Interested member with a note

- **GIVEN** Ana Lopez said she is interested and wrote "Keen to work on consensus."
- **WHEN** the lead opens her on the Suggested tab
- **THEN** the pane is titled "Why we suggested Ana"
- **AND** its body opens with "In the network": "Pressed I'm interested on your team or this role" and her note under it

#### Scenario: Member who is not interested

- **GIVEN** a suggested member did not say they are interested
- **WHEN** the lead opens them
- **THEN** no "In the network" block shows

### Requirement: Requirement count on a suggestion

The "Why suggested" pane SHALL show "N of M requirements", where M is the number of requirements listed for that person and N is how many of them the person meets.

#### Scenario: Count from the person's requirements

- **GIVEN** a suggestion lists 5 requirements and the person meets 3 of them
- **WHEN** the lead opens that suggestion
- **THEN** the pane reads "3 of 5 requirements"

### Requirement: Edit a role's match criteria

From the Suggested tab, a lead SHALL be able to open "Edit criteria", switch each of the role's requirements on or off, write who they are looking for in one free-text box (at most 500 characters, with a counter), and save both. The box SHALL open on the saved prompt (`criteriaPrompt`). The modal's title SHALL read "Edit AI criteria" and its subtitle "What the AI matches members against for <role title>." Its footer SHALL read "Changes apply from next week's suggestions." with Cancel and Save.

#### Scenario: Lead saves switched-off requirements

- **GIVEN** a lead opens "Edit criteria" for a role with requirements A, B and C, all on
- **WHEN** the lead switches B off and saves
- **THEN** the client sends `PUT /v1/job-openings/<roleUid>/match-criteria` with `{ "disabled": ["B"], "prompt": null }`
- **AND** the modal closes
- **AND** the current suggestions and their requirement counts do not change

#### Scenario: Lead saves a prompt

- **GIVEN** a lead opens "Edit criteria" and the role has no saved prompt
- **WHEN** the lead types "Ran a storage network" in the box and saves
- **THEN** the request body carries `"prompt": "Ran a storage network"` (trimmed) with the switches
- **AND** the next open of the modal shows the saved prompt

#### Scenario: Lead clears the prompt

- **GIVEN** a role has a saved prompt
- **WHEN** the lead empties the box and saves
- **THEN** the request body carries `"prompt": null`
- **AND** the prompt is cleared

#### Scenario: Prompt too long

- **WHEN** the box holds more than 500 characters
- **THEN** Save is disabled

#### Scenario: Saved switches survive a reload

- **GIVEN** a lead saved B as off
- **WHEN** the lead reloads the page and opens "Edit criteria" again
- **THEN** B shows as off and A and C show as on

#### Scenario: Cancel discards the draft

- **GIVEN** a lead switches requirements in the open modal
- **WHEN** the lead cancels or closes the modal
- **THEN** nothing is sent and the next open shows the saved switches

#### Scenario: Modal states when the change applies

- **WHEN** a lead opens "Edit criteria" for "Senior Rust Engineer"
- **THEN** the title reads "Edit AI criteria"
- **AND** the subtitle reads "What the AI matches members against for Senior Rust Engineer."
- **AND** the footer reads "Changes apply from next week's suggestions." beside Cancel and Save

#### Scenario: Analytics event on save

- **GIVEN** a lead saves the criteria
- **WHEN** the server accepts the save
- **THEN** the page sends the PostHog event `job-suggested-criteria-edited` with the team, the role, and how many requirements are on and off

### Requirement: Last enabled requirement stays on

The "Edit criteria" modal SHALL NOT let the lead switch off the last requirement that is on.

#### Scenario: One requirement left on

- **GIVEN** only requirement A is on in the modal
- **WHEN** the lead tries to switch A off
- **THEN** A stays on and its switch cannot be turned off

### Requirement: Criteria save fails

If the server refuses a criteria save, the page SHALL show an error toast, keep the saved switches as they were, and keep the modal open with the lead's draft.

#### Scenario: Server refuses the save

- **GIVEN** a lead switched B off in the modal
- **WHEN** the save request fails
- **THEN** an error toast shows
- **AND** the modal stays open with B still switched off in the draft
- **AND** the saved criteria are unchanged

### Requirement: Contact a suggested member

On the Suggested tab, the pane SHALL offer "Contact" instead of the `mailto:` "Email" button. "Contact" SHALL open a modal with one message field, prefilled with a template, at most 2000 characters, and no subject. The template SHALL greet the member by first name, introduce the lead by first name with their role on the team (or just the team when the role is unknown), name the role, ask for a short call, and sign off with the lead's first name. The subtitle SHALL link the role to its public posting (`/jobs/openings/<uid>`) in a new tab. The field SHALL carry the helper "Say what caught your eye in <first name>'s profile". The send button SHALL read "Send email" and SHALL post the message through the platform. The Applied and Interested tabs SHALL keep "Email".

#### Scenario: Lead sends a message

- **GIVEN** a lead opens a suggested member who has not been contacted for this role
- **WHEN** the lead presses "Contact", edits the prefilled message and presses "Send email"
- **THEN** the client sends `POST /v1/job-openings/<roleUid>/suggested-candidates/<memberUid>/contact` with `{ "message": <text> }`
- **AND** the modal closes
- **AND** the button reads "Contacted · <date>" with the date from the server's `contactedAt`

#### Scenario: Message length

- **GIVEN** the Contact modal is open
- **WHEN** the message is empty or longer than 2000 characters
- **THEN** "Send email" is disabled

#### Scenario: Prefilled template

- **GIVEN** the lead is Maya Chen, Head of Engineering at Filecoin Foundation
- **WHEN** she opens Contact for Ana Lopez on the Senior Rust Engineer role
- **THEN** the message starts "Hi Ana," and introduces "I'm Maya, Head of Engineering at Filecoin Foundation. I'm hiring for our Senior Rust Engineer role."
- **AND** it ends "Thanks," and "Maya"
- **AND** "Senior Rust Engineer" in the subtitle links to `/jobs/openings/<roleUid>`

#### Scenario: Other tabs keep Email

- **GIVEN** a lead opens a person on the Applied or Interested tab
- **WHEN** the person's profile has an email address
- **THEN** the pane shows the "Email" button, not "Contact"

#### Scenario: Analytics event on send

- **GIVEN** a lead presses "Send email" in the Contact modal
- **WHEN** the server accepts the message
- **THEN** the page sends the PostHog event `job-suggested-candidate-contacted`
- **AND** no event is sent when the lead only opens or closes the modal

### Requirement: Contacted state

A suggestion with a `contactedAt` SHALL show "Contacted · <date>" in place of "Contact", and this SHALL hold after a reload.

#### Scenario: Reload after contact

- **GIVEN** a lead contacted a suggested member for a role
- **WHEN** the lead reloads the page and opens that person again
- **THEN** the pane reads "Contacted · <date>" and offers no way to send a second message

#### Scenario: Already contacted by someone else

- **GIVEN** another lead already contacted this person for this role
- **WHEN** the lead sends a message and the server answers 409
- **THEN** no error toast shows
- **AND** the modal closes and the pane shows the person as contacted

### Requirement: Contact send fails

If the server refuses a message for any reason other than 409, the page SHALL show an error toast, leave the person not contacted, and keep the modal open with the message text.

#### Scenario: Server refuses the message

- **GIVEN** a lead wrote a message in the Contact modal
- **WHEN** the send request fails
- **THEN** an error toast shows
- **AND** the modal stays open with the message text unchanged
- **AND** the button still reads "Contact"

### Requirement: Candidates page URL params

The candidates page (`/teams/<id>/applicants`) SHALL open the Suggested tab when the URL has `tab=suggested`. When the URL has `edit=criteria`, the page SHALL open the Suggested tab and, once the role's criteria have loaded, open "Edit criteria" once if the role has criteria to edit. The page SHALL then remove `edit` from the URL without a navigation. `suggested=<memberUid>` SHALL keep opening that person.

#### Scenario: Link from the founder email

- **GIVEN** a role with applicants and suggestions
- **WHEN** a lead opens `/teams/T/applicants?role=R&tab=suggested`
- **THEN** the page opens on the Suggested tab

#### Scenario: Edit criteria link

- **GIVEN** the role has criteria to edit
- **WHEN** a lead opens `/teams/T/applicants?role=R&tab=suggested&edit=criteria`
- **THEN** the "Edit criteria" modal opens once the criteria load
- **AND** the URL no longer has `edit`, and a reload does not open the modal again

#### Scenario: Edit criteria link for a role with nothing to edit

- **GIVEN** the role has no criteria
- **WHEN** a lead opens the page with `edit=criteria`
- **THEN** no modal opens and `edit` is removed from the URL

### Requirement: Protocol Labs candidates page shows only Suggested

The candidates page SHALL let a lead of Protocol Labs, or a Directory admin, in to the Suggested tab. For Protocol Labs, the page SHALL show the Suggested tab alone: no Applied or Interested tab, and no applicant counts. It SHALL open on Suggested for every link. Protocol Labs applicants live in PL's own ATS. Its leads still get the weekly suggested-candidates email, and every link in that email opens this page. The team profile's count line SHALL stay hidden for Protocol Labs. Other teams SHALL not change.

#### Scenario: Protocol Labs lead follows an email link

- **GIVEN** a signed-in lead of Protocol Labs
- **WHEN** they open `/teams/<PL uid>/applicants?role=R&tab=suggested&suggested=M` from the weekly email
- **THEN** the page opens on the Suggested tab with person M selected
- **AND** they are not redirected to the team profile

#### Scenario: Protocol Labs page has no applicant tabs

- **GIVEN** a Protocol Labs role that has applicants
- **WHEN** a lead of Protocol Labs opens the candidates page
- **THEN** only the Suggested tab shows
- **AND** the page does not request the role's applicants or the team's applicant counts

### Requirement: Suggested link on the role row

On the team profile, a role's count line SHALL show "N suggested" as its own link when the role has suggestions. It SHALL open `/teams/<id>/applicants?role=<uid>&tab=suggested`. The applicants and interested count SHALL keep its own link, without `tab`.

#### Scenario: Role with applicants and suggestions

- **GIVEN** a role has 2 applicants and 3 suggestions
- **WHEN** a lead reads the role row
- **THEN** "2 applicants" links to `/teams/T/applicants?role=R`
- **AND** "3 suggested" links to `/teams/T/applicants?role=R&tab=suggested`

### Requirement: Narrow-screen back label

On a narrow screen, with a person open, the control that returns to the list SHALL read "All candidates".

#### Scenario: Back to the list

- **GIVEN** a narrow screen and a person open in the pane
- **WHEN** the lead presses "All candidates"
- **THEN** the list shows again

### Requirement: Suggested tab view analytics source

The `job-suggested-candidates-viewed` event SHALL carry `source` and `utm_content`. `source` SHALL be `email` when the page was opened with `utm_source` `job_suggested_candidates_email` or `job_suggested_candidate_intro_email`, and `app` otherwise. Only the first Suggested tab view after arrival SHALL count as from email; a later role's view is `app` with `utm_content` null.

#### Scenario: Arrival from the founder email

- **WHEN** a lead opens the page with `utm_source=job_suggested_candidates_email&utm_content=all_matches` and the Suggested tab shows
- **THEN** the event carries `source: "email"` and `utm_content: "all_matches"`

#### Scenario: Arrival from the app

- **WHEN** a lead opens the Suggested tab with no such `utm_source`
- **THEN** the event carries `source: "app"`

### Requirement: Criteria prompt box says the AI reads it

In the "Edit criteria" modal, the free-text box label SHALL read "Help us suggest better members for <role title>." ("this role" when the role has no title). Under the label, a helper text SHALL read "Tell the AI who you're looking for". Assistive technology SHALL announce the helper text and the character counter with the box.

#### Scenario: Label names the role

- **GIVEN** a lead opens "Edit criteria" for "Storage Engineer"
- **WHEN** the lead looks at the free-text box
- **THEN** its label reads "Help us suggest better members for Storage Engineer."
- **AND** the helper text "Tell the AI who you're looking for" shows under the label

#### Scenario: Role without a title

- **GIVEN** a role has an empty title
- **WHEN** a lead opens "Edit criteria" for it
- **THEN** the box label reads "Help us suggest better members for this role."

#### Scenario: Screen reader hears the helper text and the counter

- **WHEN** a screen reader user moves to the free-text box
- **THEN** the box is described by the helper text and by the counter "<n> / 500"

### Requirement: Edit AI criteria button on the Suggested tab

On the Suggested tab of the candidates page, under the tab note, the page SHALL show a small bordered grey button with the AI mark and the label "Edit AI criteria" when the role has criteria to edit. The button SHALL open the Edit criteria modal. The note SHALL NOT end in an "Edit criteria" link. The Suggested tab SHALL show no search field; the Applied and Interested tabs SHALL keep it, and a term typed there SHALL NOT filter the Suggested list.

#### Scenario: Lead opens Edit AI criteria

- **GIVEN** a lead opens the Suggested tab of a role with criteria
- **WHEN** the lead presses "Edit AI criteria" under the note
- **THEN** the Edit criteria modal opens
- **AND** the note has no "Edit criteria" link

#### Scenario: Role without criteria

- **GIVEN** a role has no criteria, or the response carries none
- **WHEN** a lead opens the Suggested tab
- **THEN** no "Edit AI criteria" button shows

#### Scenario: No search on Suggested

- **GIVEN** a lead types "ana" in the search on the Applied tab
- **WHEN** the lead opens the Suggested tab
- **THEN** no search field shows
- **AND** every suggested person is listed

#### Scenario: Search stays on Applied and Interested

- **WHEN** a lead opens the Applied or the Interested tab
- **THEN** the "Search by name or role" field shows

### Requirement: Candidates page sign-in

The team Candidates page SHALL show candidates only to a signed-in lead of the team or a Directory admin. With the Candidates feature on, a signed-out visitor SHALL go to sign-in, with a return link to the same page that keeps only the link's page fields (`role`, `candidate`, `suggested`, `tab`, `edit`) and its tracking fields (`utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `job_uid`). With the feature off, a signed-out visitor SHALL go to the team profile. A signed-in person whose sign-in data shows they are not a lead or an admin SHALL go to the team profile.

#### Scenario: Signed-out lead opens a Candidates link

- **GIVEN** the Candidates feature is on and the visitor is not signed in
- **WHEN** the visitor opens `/teams/<id>/applicants?role=<roleUid>&suggested=<memberUid>`
- **THEN** the visitor goes to sign-in, not to the team profile
- **AND** no candidate is shown

#### Scenario: Lead comes back after sign-in

- **GIVEN** a lead of the team signed in from a Candidates link with `role` and `suggested`
- **WHEN** sign-in completes
- **THEN** the Candidates page opens with that role on the Suggested tab and that person open

#### Scenario: Return link keeps only the Candidates and tracking fields

- **GIVEN** the Candidates feature is on and the visitor is not signed in
- **WHEN** the visitor opens a Candidates link with page fields, tracking fields and other query fields (such as a second `backlink`)
- **THEN** the sign-in return link holds the page and tracking fields only

#### Scenario: Every founder email link survives sign-in

- **GIVEN** the Candidates feature is on and the lead is not signed in
- **WHEN** the lead opens "View profile" (`role`, `tab=suggested`, `suggested`), "All top matches for this role" (`role`, `tab=suggested`) or "Edit criteria" (`role`, `tab=suggested`, `edit=criteria`), each with its `utm_*` fields and `job_uid`
- **THEN** the sign-in return link holds every one of those fields
- **AND** after sign-in the page opens that person, the Suggested tab, or the Edit criteria modal, and counts the view as from email

#### Scenario: Signed-out visitor while the feature is off

- **GIVEN** the Candidates feature is off and the visitor is not signed in
- **WHEN** the visitor opens a Candidates link
- **THEN** the visitor goes to the team profile, not to sign-in

#### Scenario: Signed-in person who is not on the team

- **GIVEN** a signed-in person who is not a lead of the team and is not a Directory admin
- **AND** the sign-in data states the person's permissions
- **WHEN** the person opens a Candidates link
- **THEN** the person goes to the team profile

#### Scenario: Signed-in person whose sign-in data has no permissions

- **GIVEN** a signed-in person who is not a lead of the team
- **AND** the sign-in data does not state the person's permissions
- **WHEN** the person opens a Candidates link
- **THEN** the page shows no candidates, because the server refuses them

### Requirement: GitHub contact in the job-board profile drawer

The Contact Details edit form in the job-board profile drawer SHALL show a GitHub field with the same label, placeholder, logo and validation as the member profile's Contact Details edit. On save, the form SHALL send the bare GitHub handle in the member update request, and SHALL keep the other saved contacts and the sharing preferences.

#### Scenario: Member adds a GitHub handle in the drawer

- **GIVEN** a signed-in member opens the job-board profile drawer (Update profile, or the Apply step "Complete your profile")
- **WHEN** the member presses Edit in Contact Details
- **THEN** the "Edit Contact Details" form shows a "Github" field next to Email, LinkedIn, Telegram, X (Twitter) and Bluesky
- **AND** the field shows the member's saved GitHub handle when one exists

#### Scenario: Member saves a GitHub URL

- **GIVEN** the drawer's "Edit Contact Details" form is open
- **WHEN** the member enters `https://github.com/<name>` or `<name>` in the GitHub field and saves
- **THEN** the member update request carries the bare handle `<name>` as the GitHub handle
- **AND** the saved Discord handle and the contact sharing preferences keep their values

#### Scenario: Invalid GitHub value

- **GIVEN** the drawer's "Edit Contact Details" form is open
- **WHEN** the member enters a value that is not a GitHub handle or GitHub URL and saves
- **THEN** the form shows the same validation message as the member profile's Contact Details edit and sends no request

### Requirement: GitHub contact and repositories after a drawer save

After a successful save of the drawer's Contact Details form, the drawer's Contact Details view SHALL list the GitHub handle, and the Repositories section SHALL show the public repositories of that GitHub user, or the empty text when there are none, without a page reload.

#### Scenario: Repositories fill after the save

- **GIVEN** a member with no GitHub handle opens the job-board profile drawer
- **WHEN** the member saves a GitHub handle in Contact Details
- **THEN** the drawer closes the form with no error
- **AND** the Contact Details view lists the GitHub handle
- **AND** the Repositories section refreshes and lists the repositories, or shows "No repositories to display"

### Requirement: Submit a role

The Job Board toolbar and a team profile Open roles header SHALL show **Submit a job**, with a plus icon, to a Directory Admin, and to an approved member who is not a Job Aspirant and who has a current team. On the Job Board the button SHALL sit beside Sort by. On a phone it SHALL sit on the title row. On a team profile it SHALL be the section-header link. Access level SHALL NOT hide the button. Pressing Submit a job SHALL write `?submit=open` on the current page and open the form there. `/jobs?submit=open` SHALL open the general form. `/teams/<id>?submit=open` SHALL open the form for that team and SHALL stay on the team page. Closing the form SHALL remove `submit`. A signed-out visitor SHALL go to sign-in and return to the same link. A signed-in visitor who cannot submit SHALL see the page, no form, and a short message. `/jobs?submit=<teamUid>` SHALL still open that team's form on the Job Board. A successful submit from a team page SHALL stay on that page. The form SHALL use the Submit a Deal modal and its fields. It SHALL require only title, category, and description, and a team when it asks for one. Seniority, work mode, and location SHALL be optional and SHALL show "(optional)" in the label. An empty seniority or work mode SHALL be sent as `null`, and an empty location as `[]` (LAB-3603). The description SHALL stop at 15000 characters. Category and seniority SHALL share a row, and work mode and location SHALL share a row. Location SHALL be one field. The field SHALL suggest the board's locations, and Remote SHALL be a suggestion. Enter SHALL add the typed place as a pill, including a place that is not on the list. The field SHALL hold at most 20 places. An optional posting link SHALL be accepted, and a link with no protocol SHALL be stored as https. The form SHALL NOT ask for pay. One current team SHALL show that team and no picker. Several teams from the Job Board SHALL list only those teams. The picker SHALL start on `primaryTeamUid` from `GET /v1/job-openings/submission-teams` when that team is in the list. With no primary team, or an API that does not send it, the picker SHALL start empty. A team the member already chose SHALL NOT change when the teams read ends. A team profile SHALL fix that team for a member. A Directory Admin SHALL pick a team from a dropdown that lists the first teams and searches the rest. A press on Submit with an empty required field SHALL show the field errors and SHALL NOT send a request. Submit SHALL be disabled only while a request is in flight. Success SHALL be a toast that names the role and says it is In review until the PL team approves it. A successful submit on the Job Board SHALL then scroll to that team and open the role drawer. A successful submit on a team page SHALL stay on that page and SHALL NOT open the drawer. The drawer SHALL show the same status pill as the row for a non-live role. The only events SHALL be `job-submit-form-opened` and `job-submit-form-submitted`.

#### Scenario: An approved member opens the form

- **GIVEN** an approved member who is not a Job Aspirant
- **WHEN** the member presses Submit a job on the Job Board
- **THEN** the form opens and `job-submit-form-opened` is sent

#### Scenario: A member with several teams submits a job

- **GIVEN** an approved member with two teams and a primary team
- **WHEN** the member opens Submit a job on the Job Board
- **THEN** the Team field shows the primary team
- **AND** the member can submit with only title, category, and description

### Requirement: Private role rows

In review, Rejected, and Inactive rows SHALL render inside that team's group on the Job Board and on the team profile, for an approved member of the team and for a Directory Admin. A non-live status SHALL use the Badge on the right of the row, after the time. In review SHALL use the warning Badge. A Live submission SHALL keep the normal row and SHALL NOT add a status pill. A team card the viewer manages SHALL show “N in review” in the count block and SHALL NOT show “+N new”. The public role count SHALL NOT include non-live rows. The location filter number SHALL include non-live rows this viewer can see. A selected location SHALL hide private rows that do not include it. A team with no submissions SHALL NOT get an empty card on the Job Board. On the team profile, an approved member of that team, or a Directory Admin, who sees no submissions SHALL read that there are no submitted roles. A Job Aspirant who is approved SHALL see the rows and SHALL NOT see Submit a job.

The shared private list SHALL read the first page of `GET /v1/job-openings/submissions` with `limit=100`, as before. All jobs, Open Jobs and Other statuses SHALL use it. The In review views SHALL use their own read with `status=IN_REVIEW`, and with `teamUid` for one team, which the API applies before the page and the `total` (LAB-3603, #3913). That read SHALL follow pages up to 50 (5000 rows), SHALL count a row once, and SHALL show the API `total` when every row matched the filter. Otherwise it SHALL show the rows it read. A failed page SHALL fail the read, so no partial count shows. The lab-2427 API strips `status` and `teamUid` and sends every row; the client SHALL apply the same filter again, and then has no reliable total. Every cache entry SHALL be keyed by the signed-in viewer uid. A write result and its refresh SHALL change only that viewer's entries, and each entry SHALL keep its own filter. A signed-out viewer SHALL get no private rows. The Job Board SHALL add a private row to a card only for a team the viewer may review, leads or administers (a Team Admin, LAB-3816), and a card without that access SHALL show published rows only.

### Requirement: In review views

The client SHALL show In review controls for a team only to a Directory Admin, or to an approved member of that team. Team membership SHALL come from the viewer's member profile, not from `submission-teams`, so an approved Job Aspirant on the team SHALL get the controls and SHALL NOT get Submit a job. The controls SHALL NOT widen access: the private list API SHALL decide which rows the viewer gets.

- **Team profile.** The In review tab SHALL use a `status=IN_REVIEW` and `teamUid` read, sent only for a viewer with the controls. A viewer without the controls SHALL see the header "Open Jobs (N)". A viewer with the controls SHALL see the header "Jobs" and two pill tabs: "Open Jobs" with the published rows only, and "In review" with the In review rows. Each tab SHALL show its count. While the private list loads or after it fails, the In review tab SHALL show no count, and the tab SHALL say that the rows load or did not load. An empty tab SHALL say "There are no open jobs." or "There are no jobs in review."
- **Other statuses.** A Rejected, Inactive or Closed row that the API gives the viewer SHALL show under the tabs in a group named "Other statuses (N)", with its status badge. It SHALL NOT count as an open job or a job in review. A viewer without the controls SHALL see a lead's own In review rows in this group too. A viewer without the controls SHALL see "Open Jobs (N)" with the published count.
- **Team profile link.** `/teams/<teamUid>?jobs=in-review` SHALL open the In review tab for a viewer with the controls, after access is known. A signed-out viewer, or a viewer without the controls, SHALL see the normal section and no In review rows. The param SHALL NOT change the server HTML. This is the target of the Telegram Asks link.
- **Job Board card.** A card for a team with the controls SHALL show two pill tabs when that card already has at least one In review row the viewer can see: "All jobs" with every row the viewer can see, and "In review" with the In review rows. A card with the controls and no In review row SHALL show no tabs and SHALL keep the All jobs list. Each card SHALL keep its own tab. The open In review tab SHALL read that team with `status=IN_REVIEW` and `teamUid`, and SHALL show the API `total` as its count. A card SHALL send that read only while its In review tab is open. An empty In review tab SHALL say "There are no jobs in review for this team." The "N in review" count in the count block SHALL stay for a team the viewer manages. The card tabs and the team page tabs SHALL use the compact pill.
- **Job Board queue.** A Directory Admin SHALL see a "Review" filter section with an "In review" checkbox and the count of In review rows across teams. The count and the queue SHALL come from the `status=IN_REVIEW` read. The checkbox SHALL set `review=in-review` in the URL. The board SHALL then list only the In review rows, grouped by team, with no infinite load. The public jobs API SHALL NOT get the param. The board SHALL show a loader while the private list loads, an error message if it fails, and "No jobs in review" when it is empty. For any other viewer the param SHALL do nothing.
- **Job Board queue filters.** The queue SHALL apply the board search and filters to its rows, as the public list does (LAB-3603 QA). The client SHALL apply them, because the submissions API filters only by status and team.
  - Search SHALL match the role title or the team name, with no case.
  - Role Category, seniority and location SHALL keep a row with one of the selected values. Workplace type SHALL map to work modes as in the public request.
  - A row with no value for an active filter SHALL NOT match. Team focus, team type, posted date and pay SHALL NOT apply, because a submission row does not have them.
  - The header SHALL count the queue rows and teams on screen. If the filters hide every row, the board SHALL show "No jobs in review match your search".
  - The Role Category options SHALL come from the queue rows of the same read, with the other filters applied. A selected category with no rows SHALL stay with 0. The other options SHALL stay public.
  - The queue SHALL NOT show the job alert banner. A public list error or load SHALL NOT hide the queue.
  - Cards in the queue SHALL show the rows that the board passed. They SHALL show no card tabs and SHALL send no team read. Access SHALL NOT change.

#### Scenario: A Job Aspirant opens the team's In review link

- **GIVEN** an approved Job Aspirant who is a member of a team
- **WHEN** the member opens `/teams/<teamUid>?jobs=in-review`
- **THEN** the In review tab is selected and lists the team's In review rows
- **AND** the member does not see Submit a job

#### Scenario: A signed-out visitor opens the In review link

- **GIVEN** a signed-out visitor
- **WHEN** the visitor opens `/teams/<teamUid>?jobs=in-review`
- **THEN** the section shows "Open Jobs (N)" and no tabs

#### Scenario: A Directory Admin reads the queue

- **GIVEN** a Directory Admin on the Job Board
- **WHEN** the admin ticks In review in the Review filter section
- **THEN** the board lists only In review rows, from all teams

#### Scenario: A Directory Admin filters the queue

- **GIVEN** a Directory Admin on the Job Board with In review ticked
- **WHEN** the admin selects Role Category Product, or searches for text that matches no row
- **THEN** the board lists only the In review rows that match
- **AND** the header counts those rows and their teams, for example "(0 roles across 0 teams)"

#### Scenario: No submissions on a team profile

- **GIVEN** an approved member of a team
- **AND** that team has no submissions
- **WHEN** the member opens the team profile
- **THEN** the Jobs section shows the Open Jobs and In review tabs
- **AND** each empty tab says that it has no jobs

#### Scenario: A private row without a date

- **GIVEN** an In review, Rejected, or Inactive row that has no posted or first-detected date
- **WHEN** a team lead or a Directory Admin opens the Job Board
- **THEN** the row shows no age
- **AND** the row does not show "26y ago"

### Requirement: Review, edit, hide, and restore

The View job button SHALL stay on the row when the owner menu is shown, on the Job Board and on the team profile. A Directory Admin SHALL see Approve and Reject on an In review row, on the Job Board and the team profile. A Directory Admin SHALL see Approve on a Rejected row. A Directory Admin, a team lead, a Team Admin, or an approved member of that team SHALL see Submit for review on a Rejected row. Submit for review SHALL put the role back In review. Approve on a Rejected row SHALL publish the role. A team lead, a Team Admin of that team (LAB-3816) or a Directory Admin SHALL open Edit on a submission row. The same form SHALL save the six fields and SHALL NOT change status. Mark inactive and Bring back SHALL be in the Job Board row menu, and in the team profile role drawer, for a manual or enriched role. An integration role SHALL NOT offer hide. Anyone else SHALL NOT see Edit, Mark inactive, or Bring back. After Mark inactive or Bring back succeeds, the row and the role drawer SHALL show the status in the write response at once, with no page reload. The private list read SHALL NOT come from the HTTP cache. A role that the crawler closed SHALL show Closed and SHALL NOT offer Mark inactive or Bring back. On the team profile, the page SHALL refresh its server data in place after the write (LAB-3593).

#### Scenario: Bring back a role

- **GIVEN** an Inactive row on the Job Board
- **WHEN** a team lead presses Bring back and the API answers LIVE
- **THEN** the row drops the Inactive Badge without a page reload
- **AND** the row menu shows Mark inactive and not Bring back

#### Scenario: Bring back a role that the crawler closed

- **GIVEN** an Inactive row whose source posting is closed
- **WHEN** a team lead presses Bring back and the API answers CLOSED
- **THEN** the row shows the Closed Badge
- **AND** the row menu shows neither Mark inactive nor Bring back

### Requirement: Candidate pool

A Directory Admin, or an approved member with the lead mark, or a founder or recruiting title, in a current role on a live PL Portfolio team SHALL open the candidate pool at `/jobs/candidates`. A recruiting title contains "recruit", "hiring" or "talent". A Job Aspirant SHALL NOT open the pool, also with the lead mark. A role on a deleted team SHALL NOT open it. A Directory Admin SHALL keep access in each of these cases.

Any other visitor SHALL leave the page without seeing pool data. A signed-out visitor SHALL go to sign-in. An ineligible signed-in member SHALL go to `/jobs`.

The Job Board nav item SHALL be a menu of Jobs and Candidates for a viewer who can open the pool, on desktop and on the mobile bar. Every other viewer SHALL keep a plain Job Board link. A PL Infra member who can open the pool SHALL find Jobs and Candidates in More.

The pool SHALL list eligible Job Aspirants from `GET /v1/candidate-pool`. The default order SHALL be profile completeness, then joined date. The viewer SHALL also sort by newest. The rail SHALL offer search, the viewer's open roles, skills, job search status, CV, and country. It SHALL NOT offer workplace type or relocation. A role filter SHALL match keywords in the profile and CV text. It SHALL NOT show a score.

Each row SHALL show the photo, name, job search status, role, company, years, location, up to three skills, joined date, CV or "No CV", and Reach out. The row SHALL NOT show what the person is looking for. An empty pool SHALL say "No candidates yet". A filter that matches nobody SHALL say "No candidates found" and offer to clear the filters.

CV SHALL open the stored file for people who have one, and SHALL step through those people. Reach out SHALL send one message, of 1 to 1000 characters, and SHALL confirm with a toast. A person's profile SHALL show their member profile, job search status, and CV, and SHALL step through the current list. That profile SHALL NOT show Request an intro.

Pressing a row or the name SHALL open that person's profile in a new browser tab. Pressing a row while text is selected SHALL NOT open a tab. The name SHALL be a link to the profile. The profile address SHALL be `/jobs/candidates` with `open=<memberUid>` and the current search, filters and sort, and no UTM params. The list tab SHALL keep its address, scroll position, search, filters and sort. CV and Reach out on a row SHALL work in the list tab and SHALL NOT open a new tab. In the profile tab, "Back to candidates" SHALL show the list with the same search, filters and sort in that tab. A failed refresh of the access answer SHALL NOT close a list that is already open.

The announcement email link SHALL be `/jobs/candidates?utm_source=job_candidates_announcement_email&utm_medium=email`. The launch modal link SHALL be `/jobs/candidates?utm_source=job_candidates_announcement_modal&utm_medium=modal`. Optional `utm_campaign`, `utm_term`, and `utm_content` MAY also appear on those links.

Every landing on `/jobs/candidates`, except a profile address with no UTM values that shows the profile, SHALL send `job-candidates-pool-landed` once, with `outcome` `allowed`, `sign_in_required`, or `access_denied`, plus `source` and the landing UTM values (`utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`; each `null` when absent). `source` SHALL be `email` when `utm_source` is `job_candidates_announcement_email` or `utm_medium` is `email`, `modal` when `utm_source` is `job_candidates_announcement_modal` or `utm_medium` is `modal`, and `organic` otherwise. A signed-out visitor SHALL send `sign_in_required` before the sign-in gate. A signed-in member who cannot open the pool SHALL send `access_denied` before the app sends them to `/jobs`. An eligible viewer SHALL send `allowed` when the pool shows.

`job-candidates-pool-viewed` SHALL carry `candidate_count`, `source`, and the same landing UTM values. After that view is recorded, the page SHALL remove the UTM params from the URL and SHALL keep the other query fields. A later view in the same visit SHALL then count as `organic`. Sign-in SHALL keep the UTM params on the return URL, so the arrival after sign-in still carries the landing source.

A profile address with no UTM values that shows the profile SHALL send neither `job-candidates-pool-landed` nor `job-candidates-pool-viewed`, also when the viewer goes back to the list in that tab. Showing a profile SHALL send `job-candidates-pool-profile-opened` once for that person.

#### Scenario: An eligible lead opens the pool

- **GIVEN** a current PL Portfolio team lead
- **WHEN** the lead opens `/jobs/candidates`
- **THEN** the page lists eligible Job Aspirants
- **AND** the Job Board menu shows Jobs and Candidates

#### Scenario: A recruiter without the lead mark opens the pool

- **GIVEN** a member with the title "Head of Talent" on a live PL Portfolio team, who is not a team lead and not a Job Aspirant
- **WHEN** the member opens `/jobs/candidates`
- **THEN** the page lists eligible Job Aspirants
- **AND** the rail offers the open roles of that team
- **AND** the Job Board menu shows Jobs and Candidates

#### Scenario: A lead who cannot open the pool

- **GIVEN** a team lead of a PL Portfolio team who is a Job Aspirant, or whose only PL Portfolio team is deleted, and who is not a Directory Admin
- **WHEN** the member opens `/jobs/candidates`
- **THEN** the app sends the member to `/jobs`
- **AND** the Job Board nav item is a plain link

#### Scenario: A Directory Admin who is a Job Aspirant

- **GIVEN** a Directory Admin who is a Job Aspirant
- **WHEN** the admin opens `/jobs/candidates`
- **THEN** the page lists eligible Job Aspirants

#### Scenario: A member who cannot open the pool

- **GIVEN** a signed-in member for whom the backend answers `canAccess` `false`
- **WHEN** the member opens `/jobs/candidates`
- **THEN** the app sends the member to `/jobs`
- **AND** the page does not render pool rows

#### Scenario: Arrival from the announcement email

- **GIVEN** a current PL Portfolio team lead
- **WHEN** the lead opens `/jobs/candidates?utm_source=job_candidates_announcement_email&utm_medium=email`
- **THEN** `job-candidates-pool-landed` is sent with `outcome` `allowed` and `source` `email`
- **AND** `job-candidates-pool-viewed` carries `source` `email`, `utm_source` `job_candidates_announcement_email`, and `utm_medium` `email`
- **AND** the address no longer has those UTM params

#### Scenario: A signed-out visitor arrives from the announcement email

- **GIVEN** a signed-out visitor
- **WHEN** the visitor opens `/jobs/candidates?utm_source=job_candidates_announcement_email&utm_medium=email`
- **THEN** `job-candidates-pool-landed` is sent with `outcome` `sign_in_required` and `source` `email`
- **AND** the sign-in return URL still has those UTM params

#### Scenario: A later view in the same visit

- **GIVEN** an eligible lead who already opened the pool from the announcement email
- **WHEN** the lead opens `/jobs/candidates` again in the same visit
- **THEN** `job-candidates-pool-viewed` carries `source` `organic` and `null` UTM values

#### Scenario: Open a person from the list

- **GIVEN** an eligible lead on `/jobs/candidates?q=rust&sort=newest`
- **WHEN** the lead presses a row or a name
- **THEN** a new tab opens `/jobs/candidates?q=rust&sort=newest&open=<memberUid>` with that person's profile
- **AND** previous and next step through the same list
- **AND** the list tab keeps its address and scroll position
- **AND** the new tab sends `job-candidates-pool-profile-opened` once, and no `job-candidates-pool-landed` or `job-candidates-pool-viewed`

#### Scenario: A signed-out visitor opens a profile address

- **GIVEN** a signed-out visitor
- **WHEN** the visitor opens `/jobs/candidates?q=rust&open=<memberUid>`
- **THEN** the app sends the visitor to sign-in with a return URL that keeps `q` and `open`

#### Scenario: Access refresh fails while the list is open

- **GIVEN** an eligible lead with the list open
- **WHEN** a later `GET /v1/candidate-pool/access` fails
- **THEN** the list stays open

### Requirement: Candidate pool CV filter

The rail SHALL have a "CV" section with the options "With CV" and "No CV", on desktop and in the mobile filter sheet. The section SHALL come after the open roles and before Skills. "With CV" SHALL keep the people who have a stored CV, and "No CV" the people who do not. With both options picked, or neither, the filter SHALL keep everybody. It SHALL combine with search, the other filters and the sort.

Each option SHALL show how many people in the whole pool it covers, as the other sections do. The `cv` query field SHALL hold the picked options (`yes`, `no`, or both), so a reload or a shared link keeps them. Each picked option SHALL show as an applied filter that removes it, and Clear all SHALL clear them (from 1024px the one in the filter rail; below, the one after the chips). The badge in the filter rail and the number on the phone's Filters button SHALL count each picked value, and the search as one, so they match the chips (LAB-3821). The number of candidates in the heading, the list and the empty state SHALL follow the filter.

For LAB-3798, the app SHALL send `job-candidates-pool-cv-filter-changed` only when the viewer picks or clears a CV option, removes a CV chip, or uses Clear all while a CV option is picked. The event SHALL send `action` (`applied` or `cleared`), `cv_option` (`yes`, `no` or `all`), `cv_filter_state` (`yes`, `no`, `both` or `none`) after the change, and `result_count`, the integer number of listed candidates after the change. Clear all sends `cleared`, `all` and `none`. A page load with `cv` in the address SHALL NOT send it. The event SHALL NOT have member fields, the search text or other filters.

#### Scenario: Only people with a CV

- **GIVEN** an eligible viewer on `/jobs/candidates`
- **WHEN** the viewer picks "With CV"
- **THEN** the list and its count show only the people who have a CV
- **AND** the address has `cv=yes`
- **AND** the applied filters show "With CV"

#### Scenario: Both options

- **WHEN** the viewer picks "With CV" and "No CV"
- **THEN** the list shows everybody the other filters keep

#### Scenario: Nobody matches

- **GIVEN** a search that only people with a CV match
- **WHEN** the viewer picks "No CV"
- **THEN** the page says "No candidates found" and offers to clear the filters

#### Scenario: CV filter event (LAB-3798)

- **GIVEN** an eligible viewer on `/jobs/candidates` with no CV option picked
- **WHEN** the viewer picks "With CV" and then "No CV"
- **THEN** the app sends `job-candidates-pool-cv-filter-changed` two times
- **AND** the events have `action: applied`, with `cv_option` `yes` then `no` and `cv_filter_state` `yes` then `both`
- **AND** each event has `result_count`, the number of candidates in the list after the change

### Requirement: Candidate pool AI summary on the list

When a person in `GET /v1/candidate-pool` has an `aiSummary`, their row SHALL show its `brief` under the role line, on at most two lines, with no label or icon. Without one, the row SHALL show nothing in its place. A missing or unreadable `aiSummary` SHALL count as no summary and SHALL NOT fail the list. When at least one listed person has a summary, one line above the rows SHALL read "Summaries are written by AI from CVs and bios."

#### Scenario: Some people have a summary

- **GIVEN** a list where one person has a summary from the CV, one from the bio, and one has none
- **WHEN** the viewer opens `/jobs/candidates`
- **THEN** the first two rows show their sentence and the third shows none
- **AND** the line about AI shows once above the rows

#### Scenario: Nobody listed has a summary

- **WHEN** no person in the current list has a summary
- **THEN** the line about AI does not show

### Requirement: Candidate pool AI summary of the CV

For a summary with `source` `cv` that has points, the person's profile SHALL show a section "AI summary of the CV" after Job search, with the line "Key skills and experience, written by AI from the CV", the points, and a "Read the full CV" button when the person has a CV. The CV window SHALL show the same title and points above the document, in the part that scrolls, so they scroll away with it. Stepping to another person SHALL start that part at the top. A summary with `source` `profile` SHALL show on the row only.

"Read the full CV" SHALL open the CV window over the profile and SHALL send `job-candidates-pool-cv-opened`. Stepping in that window SHALL also step the profile under it, and SHALL NOT send `job-candidates-pool-profile-opened` while the window is open. Closing the window on another person SHALL send it once for that person. Reach out in that window SHALL close it and open the message form for the same person.

#### Scenario: Read the CV from the profile

- **GIVEN** the profile of a person with a summary from the CV
- **WHEN** the viewer presses "Read the full CV"
- **THEN** the CV window opens on that person, with the summary above the document

#### Scenario: Step through CVs over the profile

- **GIVEN** the CV window open over Ada's profile
- **WHEN** the viewer steps to Bob, then to Cleo, and closes the window
- **THEN** the page shows Cleo's profile
- **AND** `job-candidates-pool-profile-opened` is sent for Cleo and not for Bob

#### Scenario: A summary from the bio

- **GIVEN** the profile of a person whose summary comes from the bio
- **THEN** the profile has no AI summary section

### Requirement: Ask the agent about a candidate

A person's profile and the CV window SHALL show "Ask the agent" before the other actions (LAB-3783) only when all three hold: `GET /v1/candidate-pool/access` answers `canAccess`, the viewer has the LabOS agent, and the person's `agentAvailable` in `GET /v1/candidate-pool` is `true`. A missing or unreadable `agentAvailable` SHALL count as no, and SHALL NOT fail the list.

A press SHALL open the agent on that person (`openspec/specs/labos-agent/spec.md`, "A candidate has a chat of their own"). In the CV window it SHALL close the window first. From the list, it SHALL also open that person's profile in the same tab.

#### Scenario: Not available for this person

- **GIVEN** an eligible viewer with the agent
- **WHEN** the person has `agentAvailable` `false`
- **THEN** the profile and the CV window show no "Ask the agent"

#### Scenario: From the CV window on the list

- **WHEN** the viewer presses "Ask the agent" in Ada's CV window
- **THEN** the window closes, Ada's profile shows, and the agent opens with "Ask me about Ada"

### Requirement: Candidate pool access answer

The backend decides who can open the candidate pool. The app SHALL use only `canAccess` from `GET /v1/candidate-pool/access`, and SHALL NOT check the lead mark or the title itself. `leadTeams` in the response holds the teams whose open roles the viewer can filter by, also when the viewer qualifies by title.

#### Scenario: Access without a lead mark

- **GIVEN** a member with no lead mark for whom the backend answers `canAccess` `true`
- **WHEN** the member opens `/jobs/candidates`
- **THEN** the pool shows

### Requirement: The profile step tells a listed Job Aspirant who sees their profile

The profile step of the job board (step 2 of the apply flow, and the profile drawer the board's banner opens) SHALL open with the heading "Review your profile" for a Job Aspirant, a member who has the `job_aspirant` policy. Under the heading, the step SHALL show this text to a Job Aspirant whom the Candidates page lists: "Founders, team leads and recruiters see your profile among others on the Candidates page. We use AI to match you to their open roles. Add more details to jump higher on the list of qualified candidates."

The page lists a Job Aspirant who is not rejected and whose job search status is not "Not looking". A Job Aspirant awaiting approval is listed. A Job Aspirant who is not listed SHALL see the heading without the text. Everybody else SHALL see neither. The step SHALL NOT preview the member's row on the Candidates page.

#### Scenario: Job Aspirant awaiting approval

- **GIVEN** a Job Aspirant whose account is not approved yet
- **WHEN** the profile step opens
- **THEN** the step starts with "Review your profile" and the text under it

#### Scenario: Not a Job Aspirant

- **GIVEN** a member without the `job_aspirant` policy
- **WHEN** the profile step opens
- **THEN** neither the heading nor the text shows

#### Scenario: Not listed

- **GIVEN** a Job Aspirant who is rejected, or whose job search status is "Not looking"
- **WHEN** the profile step opens
- **THEN** the heading shows without the text

### Requirement: The profile step starts from the CV for a Job Aspirant

For a Job Aspirant, listed on the Candidates page or not, the profile step SHALL show the CV card first, then the name and role card, then the contact details. The step SHALL keep "Loading profile…" until the requests for the stored CV and the experience have ended, so no card moves down after it shows. When one of them fails, the step SHALL show the cards. After that, the step SHALL NOT go back to "Loading profile…".

The CV card's title SHALL be "Your CV", with "(Optional)" while it offers the first upload and without it while a stored CV is being replaced. While the CV card offers the first upload, the line "or fill it in yourself" SHALL stand between it and the name and role card. The line SHALL NOT show when a CV is stored, while a stored CV is being replaced, or while the details read from a CV are under review.

For every other member, the name and role card SHALL come before the CV card, without the line. The upload card's title SHALL be "Upload your CV (Optional)", and the cards SHALL NOT wait for the stored CV or the experience.

#### Scenario: Job Aspirant without a CV or work history

- **GIVEN** a Job Aspirant with no stored CV and no experience
- **WHEN** the profile step opens
- **THEN** the cards read: the CV upload, "or fill it in yourself", the name and role card, the contact details

#### Scenario: The stored CV is slow or fails

- **GIVEN** a Job Aspirant whose profile is loaded and whose stored CV request is still running
- **WHEN** the profile step opens
- **THEN** the step shows "Loading profile…" and no cards
- **AND** when the request ends, also with an error, all the cards show at once

#### Scenario: Job Aspirant with a stored CV

- **GIVEN** a Job Aspirant with a stored CV
- **WHEN** the profile step opens
- **THEN** the "Your CV" card stands above the name and role card, with no line between them

#### Scenario: Member

- **GIVEN** a member without the `job_aspirant` policy, with no stored CV and no experience
- **WHEN** the profile step opens
- **THEN** the name and role card comes first and the CV upload second

### Requirement: The CV card stays until the member is done with it

In the profile step, the card that reads and reviews a CV SHALL stay on screen from the moment a file is read until the member saves the review, cancels the read or the review, leaves a failed read, or chooses to add the details by hand. A new answer about the stored CV or the experience SHALL NOT close it. After that the step SHALL show the stored CV again when there is one, without a reopen of the step. A file SHALL be read again only when the member presses "Try again" after a failed read.

#### Scenario: A saved Replace

- **GIVEN** a member with a stored CV who pressed Replace and picked a file
- **WHEN** the member saves the review
- **THEN** the card with the stored CV shows again in the same place

#### Scenario: Cancel while a replacement is read

- **GIVEN** a member with a stored CV whose replacement file is being read
- **WHEN** they press Cancel
- **THEN** the card with the stored CV shows again and the file is not uploaded a second time

#### Scenario: The stored CV request answers late

- **GIVEN** the stored CV request failed and the member has a CV review open
- **WHEN** the request is sent again and answers
- **THEN** the review stays open with its choices

### Requirement: The board tells a listed Job Aspirant about the Candidates page

The banner slot of `/jobs` SHALL show one banner, "Teams can find you on Candidates", to a Job Aspirant whom the Candidates page lists, also when their profile is full. Its text SHALL read: "Founders, team leads and recruiters see your profile among others on the Candidates page. We use AI to match you to their open roles. Add more details to jump higher on the list of qualified candidates." Its button SHALL open the profile drawer. The button SHALL read "Add your CV" without a stored CV, "Keep your profile up to date" with one, and "Update profile" when neither the browser nor the server could read it. The banner SHALL wait for the first answer of the two. A Job Aspirant who is not listed SHALL keep the banner "The more complete your profile, the better teams can find you." until every section has a value, and a rejected one SHALL see no banner.

#### Scenario: Listed, without a CV

- **GIVEN** a listed Job Aspirant with no stored CV
- **WHEN** they open `/jobs`
- **THEN** the slot holds one banner, with the button "Add your CV"

#### Scenario: Not looking

- **GIVEN** a Job Aspirant whose job search status is "Not looking"
- **WHEN** they open `/jobs`
- **THEN** no text says that teams see them on the Candidates page

### Requirement: The profile visibility modal shows once

The app SHALL show the modal "How teams find your profile" once to a Job Aspirant whom the Candidates page lists and whose `profile_visibility_announcement` UI flag is not set. It SHALL show when the apply flow closes after they signed up on this visit, on any page with that flow, and otherwise on their first visit to `/jobs`. It SHALL follow the rules of the Candidates launch modal for other dialogs, focus and reduced motion, and SHALL also wait while the apply flow or the profile drawer is open, the flow's drawer exit included (LAB-3673).

On desktop and phone, the modal SHALL say “Only eligible founders, team leads and recruiters see your profile among others on the Candidates page. We use AI to match you to their open roles.” The sign-up modal, employer announcement modal and Candidates page access SHALL stay unchanged.

Not now, the ✕, Escape and a click on the backdrop SHALL close it and set the flag once. The other button SHALL do the same and open the profile drawer. The labels SHALL follow the banner's; the second step SHALL read "Add your CV" only when the member has no stored CV, and "Add more details" otherwise. The modal SHALL NOT mention an AI summary while summaries are not on for everyone.

For LAB-3796, the app SHALL send `job-profile-visibility-modal-viewed` after the modal mounts in the document. Send it at most once per member per page load, even if the modal reopens or the controller remounts. The app SHALL send `job-profile-visibility-modal-dismissed` only when the member dismisses a modal that they saw and the seen guard accepts that action. A temporary close and the profile button SHALL NOT send a dismissal event. The profile button SHALL keep `job-apply-drawer-opened` with `trigger: candidates-modal`.

Both new events SHALL send `viewer_state`, `source`, `entry` (`after-sign-up` or `board-visit`), and `has_cv` (boolean or null). The dismissal event SHALL also send `dismiss_method` (`not-now`, `close-button`, or `escape-or-backdrop`). The app SHALL NOT add member fields or profile content to either event.

#### Scenario: Right after sign-up

- **GIVEN** a Job Aspirant who signed up from a role and came back to its apply flow
- **WHEN** they close the flow
- **THEN** the modal shows

#### Scenario: First visit to the board

- **GIVEN** a listed Job Aspirant who has not seen the modal
- **WHEN** they open `/jobs`
- **THEN** the modal shows

#### Scenario: Seen

- **GIVEN** the modal is open
- **WHEN** they close it in any way
- **THEN** the flag is saved and the modal never shows again to this member

### Requirement: One announcement per visit

A member who is due both the Candidates launch modal and the profile visibility modal SHALL see at most one of them per page load. The other SHALL stay unseen and show on a later visit.

#### Scenario: Due both

- **GIVEN** a member who is due both modals
- **WHEN** they open `/jobs` and close the modal that shows
- **THEN** the other modal does not show until a later page load

### Requirement: Candidates launch modal audience

The app SHALL show the Candidates launch modal once to a signed-in member whose `candidates_announcement` UI flag is not set and for whom `GET /v1/candidate-pool/announcement` answers `{ "show": true }`. The app SHALL send that request only while the flag is not set. It SHALL never send it, or show the modal, for a signed-out visitor.

#### Scenario: A member in the audience

- **GIVEN** a signed-in member in the launch audience who has not seen the modal
- **WHEN** the member opens a Directory page
- **THEN** the modal "Find candidates for your roles" shows

#### Scenario: Seen on another device

- **GIVEN** a member whose `candidates_announcement` flag is set
- **WHEN** the member opens a Directory page on any device
- **THEN** the modal does not show
- **AND** the app does not ask the announcement endpoint

#### Scenario: Outside the audience

- **GIVEN** a signed-in member for whom the endpoint answers `{ "show": false }`
- **WHEN** the member opens a Directory page
- **THEN** the modal does not show
- **AND** the app does not set the flag

#### Scenario: Signed out

- **GIVEN** a signed-out visitor
- **WHEN** the visitor opens a Directory page
- **THEN** the modal does not show
- **AND** the app does not ask the announcement endpoint

### Requirement: Candidates launch modal members

The backend decides the launch audience. It SHALL be the approved members with the lead mark, or a founder or recruiting title, in a current role on a live PL Portfolio team. A Job Aspirant SHALL NOT be in it. A Directory Admin SHALL be in it only with such a role.

#### Scenario: A Directory Admin without such a role

- **GIVEN** a Directory Admin with no role on a PL Portfolio team
- **WHEN** the admin opens a Directory page
- **THEN** the modal does not show
- **AND** the admin can still open `/jobs/candidates`

### Requirement: Candidates launch modal read failure

When the announcement endpoint fails, or does not answer in 5 seconds, the app SHALL show no modal and no toast, SHALL NOT sign the member out or reload the page, and SHALL ask again only on the next page load: after the member leaves the site and comes back, not on a move between pages inside the app.

#### Scenario: The endpoint answers an error

- **GIVEN** a signed-in member who has not seen the modal
- **WHEN** the endpoint answers 401, 404 or 500
- **THEN** the page stays as it is, with no modal and no toast
- **AND** the member stays signed in

#### Scenario: Leaving and coming back

- **GIVEN** the read failed on this page load
- **WHEN** the member leaves the site and opens a Directory page again, and the endpoint now answers `{ "show": true }`
- **THEN** the app asks again and the modal shows

### Requirement: Candidates launch modal counts as seen

Not now, the ✕, Escape and a click on the backdrop SHALL close the modal and set `candidates_announcement` once through `PATCH /v1/members/:uid/ui-flags`. Browse candidates SHALL do the same and open `/jobs/candidates?utm_source=job_candidates_announcement_modal&utm_medium=modal`. The modal SHALL NOT count as seen until the member closes it, and SHALL stay open on a client navigation.

For LAB-3798, the app SHALL send `job-candidates-announcement-modal-viewed`, with no properties, after the modal mounts in the document. Send it at most once per member per page load, even if the modal steps aside for another dialog and comes back. The app SHALL send `job-candidates-announcement-modal-dismissed` only when the member closes a modal that they saw and the seen guard accepts that close. It SHALL send `dismiss_method` (`not-now`, `close-button` or `escape-or-backdrop`). Browse candidates, the automatic seen mark on `/jobs/candidates` and a step aside SHALL NOT send a dismissal event. Browse candidates SHALL keep its landing attribution. Neither event SHALL have member fields.

#### Scenario: Not now

- **GIVEN** the modal is open
- **WHEN** the member presses Not now
- **THEN** the modal closes and the flag is saved
- **AND** the modal never shows again to this member

#### Scenario: Browse candidates

- **GIVEN** the modal is open
- **WHEN** the member presses Browse candidates
- **THEN** the flag is saved
- **AND** the app opens `/jobs/candidates` with the modal's UTM params

#### Scenario: A double click

- **GIVEN** the modal is open
- **WHEN** the member double-clicks a button
- **THEN** the app saves the flag once and navigates at most once

### Requirement: Candidates launch modal on the Candidates page

`/jobs/candidates` SHALL NOT show the modal. When a member in the launch audience opens that page by any way, the app SHALL set `candidates_announcement` once. It SHALL NOT set the flag for a member outside the audience.

#### Scenario: Arrival from the email

- **GIVEN** a member in the audience who has not seen the modal
- **WHEN** the member opens `/jobs/candidates` from the announcement email
- **THEN** the modal does not show there
- **AND** the flag is saved, so it does not show later

### Requirement: Candidates launch modal and other dialogs

The modal SHALL wait while another dialog or drawer is open, or while the address holds a link that opens one, and SHALL show after it closes. The links it waits for are `?news`, `?post`, `?event`, `?job`, `?applyTo`, `?interestIn`, `?submit`, `?dialog`, `?agent`, `?itemId`, `?showmodal`, the MCP connections drawer (`?request`, `?connection`), and these with one value: `?edit=criteria` (Edit criteria), `?settings=deployment` (an AI app's Deployment settings). Other values of `edit`, `topics` and `settings` open no dialog and do not make it wait. If another dialog opens over it, the modal SHALL step aside without counting as seen, and SHALL return after that dialog closes. The page SHALL scroll again once every dialog is closed, in any order.

#### Scenario: A shared news story

- **GIVEN** a member in the audience opens a link to a news story
- **WHEN** the story opens
- **THEN** the modal does not show over it
- **AND** the modal shows after the member closes the story

#### Scenario: A link to Edit criteria

- **GIVEN** a member in the audience opens `/teams/<id>/applicants?edit=criteria`
- **WHEN** the page loads
- **THEN** the modal does not show over Edit criteria
- **AND** it shows after the member closes it

#### Scenario: A filter that is not a dialog

- **GIVEN** a member in the audience opens a page with `?topics=ai`
- **WHEN** the page loads
- **THEN** the modal shows

### Requirement: Candidates launch modal copy

The Candidates launch modal paragraph SHALL read: "The Job Board has a new Candidates page. It lists job seekers from outside the PL network. Each person created a job profile and is open to hearing from network teams. You can filter by your open roles, read their CVs and reach out with one message."

#### Scenario: The modal shows

- **GIVEN** the Candidates launch modal is open
- **THEN** its paragraph reads exactly as above

### Requirement: Candidates launch modal placement

The modal SHALL NOT show in the events embed, on the sign-in page for other apps, on pages without the site chrome, or on a full-page AI app (`/apps/<app>` with "hide top navigation"), where the site header is left out too. Focus SHALL move into the modal when it opens, on no button, and back when it closes. With reduced motion, the modal SHALL open and close with no animation.

#### Scenario: A member is typing

- **GIVEN** a member in the audience types in a field when the modal opens
- **WHEN** the member presses Enter or Space
- **THEN** no button of the modal is pressed
- **AND** focus returns to the field after the modal closes

#### Scenario: A full-page AI app

- **GIVEN** a member in the audience opens an AI app that hides the top navigation
- **WHEN** the app shows
- **THEN** the modal does not show

### Requirement: A page load of the board already knows the signed-in member

On a page load of `/jobs`, the server SHALL read the signed-in member's job alert and what decides their banner, so that the list does not move when the browser learns them (LAB-3835). When the address has no params, or only `utm_*` and `ref`, and the member has a job alert with filters, the server SHALL send them to the board with those filters and keep these params. Any other address SHALL open as asked. The first HTML SHALL hold the alert line and the banner.

Each read SHALL use the member's own token and SHALL NOT be cached, and nothing read for one member SHALL reach another. The page SHALL wait at most 1.5 s for the two together; what it could not read, the browser SHALL find out. The server SHALL read nothing about the member but the alert before it sends them on. The board SHALL compare the alert with the address as the address holds the filters: Remote is one filter there, also for an alert with only one of its two work modes. An alert that comes without some of its filter lists SHALL count as one with these lists empty. The browser's own answer SHALL replace the server's. The server SHALL read nothing about the member for a signed-out visitor, or for a move inside the app.

#### Scenario: A member with a job alert

- **GIVEN** a signed-in member whose job alert is for Engineering roles
- **WHEN** they load `/jobs`
- **THEN** the first list they see is the one for Engineering, with the job alert line above it

#### Scenario: The member clears the filters

- **GIVEN** the board opened with the filters of the member's job alert
- **WHEN** the member clears the filters
- **THEN** the board shows every role, and the alert's filters do not come back

#### Scenario: A signed-out visitor

- **WHEN** a signed-out visitor loads `/jobs`
- **THEN** the server asks for the list only

#### Scenario: The member's data is slow

- **GIVEN** the API does not answer about the member within 1.5 s
- **WHEN** the member loads `/jobs`
- **THEN** the board shows the list, and the browser applies the alert and shows the banner when it has them
