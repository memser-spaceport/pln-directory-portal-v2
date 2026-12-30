# profiles Specification

## Purpose

What member, team and project profile pages give a search engine crawler and a signed-out visitor: the public profile in the first HTML response, and a real "not found" for a profile that does not exist. Also what a member sees on their own profile about who can see each section.

## Requirements

### Requirement: Profile content is in the server HTML

The first HTML response for a member, team or project profile SHALL contain the profile's public content, readable without running JavaScript. A loading state alone does not satisfy this. A member's bio and a team's about text SHALL be folded to their closed height in that HTML, with the whole text in it, so the sections below do not move up when the page loads (LAB-3835).

#### Scenario: Member profile, fetched without JavaScript

- **GIVEN** an approved member with a name, a role, at least one team and a bio
- **WHEN** a client without cookies requests `/members/<uid>` and reads the HTML without running scripts
- **THEN** the HTML contains the member's name, role, each team's name and the bio text

#### Scenario: Project profile, fetched without JavaScript

- **GIVEN** an existing project with a name and a description
- **WHEN** a client without cookies requests `/projects/<uid>` and reads the HTML without running scripts
- **THEN** the HTML contains the project's name and description text

#### Scenario: Team profile keeps its content

- **GIVEN** an existing team with a name and an about text
- **WHEN** a client without cookies requests `/teams/<uid>` and reads the HTML without running scripts
- **THEN** the HTML contains the team's name and about text, as it does today

### Requirement: Server HTML carries only public data

The server HTML of a member profile SHALL contain only what a signed-out visitor may see. Private fields and edit controls SHALL appear only after the page has loaded in the browser and confirmed the viewer may see them.

#### Scenario: Signed-in owner opens their profile

- **GIVEN** a signed-in member opens their own profile
- **WHEN** the page first renders, before the private profile has loaded
- **THEN** it shows the public profile without edit controls
- **AND WHEN** the private profile has loaded
- **THEN** the page shows their private fields and the edit controls, as today

#### Scenario: Server HTML has no private contact fields

- **GIVEN** a member whose email and contact handles are hidden from signed-out visitors
- **WHEN** a client without cookies requests `/members/<uid>`
- **THEN** the HTML contains neither the email address nor the hidden handles

### Requirement: Contact details follow the member's visibility switch

An approved signed-in member SHALL see another member's email, LinkedIn, Telegram, GitHub, Discord, X, Bluesky, and GitHub projects when that member's visibility switch is on. A contact flag that was never saved SHALL count as on. When the switch is off, those values SHALL be omitted for other members. Signed-out visitors SHALL keep the blurred panel, and those values SHALL stay out of the public HTML. A Job Aspirant SHALL get no contact section on someone else's profile. Office hours SHALL stay outside this switch.

#### Scenario: Switch on, including flags that were never saved

- **GIVEN** a member whose preferences object has no contact flags, so the visibility switch reads as on
- **WHEN** an approved signed-in member opens that profile
- **THEN** they see the email, LinkedIn, Telegram, GitHub, Discord, X, Bluesky, and GitHub projects

#### Scenario: Switch off

- **GIVEN** a member whose contact flags are false
- **WHEN** an approved signed-in member opens that profile
- **THEN** the email, LinkedIn, Telegram, GitHub, Discord, X, Bluesky, and GitHub projects are omitted

### Requirement: An unknown profile answers "not found"

A member, team or project profile SHALL answer HTTP 404 with the not-found page when the directory API reports the id as not found.

#### Scenario: Unknown member id

- **GIVEN** no member has the uid `doesnotexist000000000000`
- **WHEN** a client without cookies requests `/members/doesnotexist000000000000`
- **THEN** the response status is 404 and the page is the site's not-found page

#### Scenario: Unknown team id

- **GIVEN** no team has the uid `doesnotexist000000000000`
- **WHEN** a client requests `/teams/doesnotexist000000000000`
- **THEN** the response status is 404 and the page is the site's not-found page

#### Scenario: Unknown project id

- **GIVEN** no project has the uid `doesnotexist000000000000`
- **WHEN** a client requests `/projects/doesnotexist000000000000`
- **THEN** the response status is 404 and the page is the site's not-found page

#### Scenario: Member hidden from signed-out visitors

- **GIVEN** a member who is not visible in the directory (for example, not yet approved)
- **WHEN** a client without cookies requests their profile
- **THEN** the response status is 404

#### Scenario: Team hidden from signed-out visitors

- **GIVEN** a team at access level `L0`, which the directory API refuses to a signed-out visitor with `403 "Team is inactive"`
- **WHEN** a client without cookies requests `/teams/<uid>`
- **THEN** the response status is 404 and the page is the site's not-found page

#### Scenario: Signed-in lead or admin opens a team hidden from the public

- **GIVEN** a signed-in lead of an `L0` team, or a directory admin
- **WHEN** they open the team's profile
- **THEN** the page shows the team, as the API allows them

#### Scenario: Any other signed-in viewer opens a team hidden from the public

- **GIVEN** a signed-in viewer who is neither a lead of the `L0` team nor an admin
- **WHEN** they open the team's profile
- **THEN** the page shows the site's not-found page, not the error page

### Requirement: A failed lookup is not "not found"

A profile page SHALL NOT answer 404 when the directory API fails for any reason other than "not found" or a team hidden from a signed-out visitor (a 5xx, a 429, another 403, a timeout or a network error). It SHALL show the existing error page, so a crawler retries later. A signed-in viewer SHALL get today's behaviour, because only the browser knows what they may see.

#### Scenario: API outage

- **GIVEN** the directory API answers 503 for a member, team or project id
- **WHEN** a client requests that profile
- **THEN** the response is not a 404
- **AND** the page either loads the profile in the browser or shows the error message, as today

#### Scenario: Signed-in viewer opens a profile hidden from the public

- **GIVEN** a signed-in member who is still pending approval
- **WHEN** they open their own profile
- **THEN** the page does not answer 404 and shows their profile once it loads, as today

### Requirement: A profile that failed to load is not indexed

A member, team or project profile whose directory API lookup failed SHALL be marked `noindex, follow`, so an error answered with status 200 is never indexed as the profile. A loaded profile SHALL NOT be marked `noindex`.

#### Scenario: API outage

- **GIVEN** the directory API answers 503 or 429 for a member, team or project id
- **WHEN** a crawler requests that profile
- **THEN** the page is marked `noindex, follow`

#### Scenario: Loaded profile

- **GIVEN** the directory API returns the profile
- **WHEN** a crawler requests it
- **THEN** the page is not marked `noindex`

### Requirement: A profile describes itself in its own words

The meta description of a team or project profile SHALL be the profile's own text as plain text, not a template shared by every profile. A team uses its short description, then its long one; a project uses its tagline, then its description. Only a profile with none of these SHALL use "<name> on Protocol Labs Directory".

#### Scenario: Team with a short description

- **GIVEN** a team whose short description is "Builds open **labs**."
- **WHEN** a client requests its profile
- **THEN** the meta description and the share-card descriptions are "Builds open labs."

#### Scenario: Project with no text of its own

- **GIVEN** a project with no tagline and no description
- **WHEN** a client requests its profile
- **THEN** the meta description is "<name> on Protocol Labs Directory"

### Requirement: Old team links redirect to the team

A team profile requested by its old Airtable record id (`/teams/rec…`) SHALL redirect permanently (308) to the team's profile at its uid. An id that belongs to no team SHALL answer 404. If the lookup itself fails, the page SHALL show its error, not a 404.

#### Scenario: Known Airtable id

- **GIVEN** a team whose Airtable record id is `recA` and whose uid is `T`
- **WHEN** a client requests `/teams/recA`
- **THEN** the response is a 308 redirect to `/teams/T`

#### Scenario: Unknown Airtable id

- **GIVEN** no team has the Airtable record id `recZ`
- **WHEN** a client requests `/teams/recZ`
- **THEN** the response status is 404 and the page is the site's not-found page

#### Scenario: Airtable lookup fails

- **GIVEN** the API fails while looking up the Airtable record id `recA`
- **WHEN** a client requests `/teams/recA`
- **THEN** the response is not a 404 and the page shows the error message

### Requirement: One Events section on the member profile

With the event drawer flag on, a member profile SHALL show one Events section in place of the IRL contributions block. It holds two groups: what the member is going to, and Past events. With the flag off, the profile SHALL show the IRL contributions block as today.

#### Scenario: Flag off

- **GIVEN** the build has `NEXT_PUBLIC_SHOW_EVENT_DRAWER` unset and a member with past events
- **WHEN** anyone opens the member's profile
- **THEN** the profile shows the IRL contributions block as today

### Requirement: The Events section's title and group labels

The section SHALL always be titled "Events" (LAB-3230). Each group present SHALL have its label: "<First name> is going to" (or "You're going to" for the owner) and "Past events" (LAB-3234). The going label SHALL appear only above upcoming cards: an upcoming group that shows the owner's empty state has no label. With neither group, the section SHALL be absent.

#### Scenario: Only past events

- **GIVEN** a member with three past events and nothing upcoming
- **WHEN** another signed-in member opens the profile
- **THEN** the section is titled "Events", with the label "Past events" above the past cards

#### Scenario: Both groups

- **GIVEN** Ana is going to two events and has three past events
- **WHEN** another signed-in member opens Ana's profile
- **THEN** the section is titled "Events", with "Ana is going to" above the upcoming cards and "Past events" above the past cards

### Requirement: Upcoming event cards

Each upcoming event SHALL be a grey card in one column, every card the section's full width (LAB-3234). A card shows:

- a date tile (month, day);
- the title;
- the city, or the date range and city for a multi-day event;
- the member's role (Host, Speaker, Sponsor) when it isn't plain attendance;
- up to three faces and "N going";
- "You're going too" when the viewer is also going.

The date tile and the date range SHALL be read in the event's own time zone: the one the event has, otherwise its gathering's, otherwise UTC, as on All Events.

Pressing the card's title SHALL open the event drawer on that event. Upcoming events SHALL be soonest first.

#### Scenario: Viewer going to the same event

- **GIVEN** Ana and the viewer are both going to event A
- **WHEN** the viewer opens Ana's profile
- **THEN** event A's card shows "You're going too"

#### Scenario: Card opens the drawer

- **WHEN** a signed-in member presses an upcoming card's title
- **THEN** the event drawer opens on that event

### Requirement: Past event cards

Each past event SHALL be the same grey card, in the same single column. The date tile shows the month and year, read in the event's time zone as on upcoming cards (a Demo Day's in UTC), followed by the event name, the city and any role that isn't plain attendance. The city SHALL be the event location's text up to its first comma, and absent when there is none. Past cards SHALL be newest first and SHALL NOT be links.

#### Scenario: Past event with a role

- **GIVEN** a member who spoke at "Founders Forum" in "Lisbon, Portugal" in March 2026
- **WHEN** anyone opens their profile
- **THEN** a past card shows "MAR", "2026", "Founders Forum", "Lisbon" and a "Speaker" tag

### Requirement: Long lists show four cards per group

Each group SHALL show at most 4 cards, then "Show all N upcoming events" or "Show all N past events". Pressing it SHALL show the rest of that group in place.

#### Scenario: Seven past events

- **GIVEN** a member with seven past events
- **WHEN** anyone opens their profile
- **THEN** four past cards show, then "Show all 7 past events"
- **AND** pressing it shows all seven

### Requirement: Who sees a member's upcoming events

Upcoming events SHALL be shown to signed-in members only. Signed-out visitors SHALL see past events only. There is no choice to hide an event (LAB-3234); an event hidden before that SHALL still be shown only to the member themself. The server HTML SHALL contain no upcoming events.

#### Scenario: Signed-out visitor

- **GIVEN** a member going to two events with three past events
- **WHEN** a signed-out visitor opens the profile
- **THEN** the section is titled "Events" and shows the three past events only

#### Scenario: Event hidden before LAB-3234

- **GIVEN** Ana is going to event A, which she hid before hiding was removed
- **WHEN** another signed-in member opens Ana's profile
- **THEN** event A is not shown

### Requirement: Where the Events section sits

The Events section SHALL sit under Office Hours when the viewer sees at least one upcoming event, and always for the owner. Otherwise it SHALL sit where the IRL contributions block sits today, after Contributions and before Repositories.

#### Scenario: Member with upcoming plans

- **GIVEN** a member going to one event
- **WHEN** another signed-in member opens the profile
- **THEN** the Events section is directly under Office Hours

#### Scenario: Member with past events only

- **GIVEN** a member with past events and nothing upcoming
- **WHEN** another signed-in member opens the profile
- **THEN** the Events section sits after Contributions and before Repositories

### Requirement: The owner adds an event from their profile

On their own profile, a member with permission to mark attendance SHALL have "Add event", in the section header when they have upcoming events and in the empty state otherwise. It SHALL open "Add an event you're going to": a list of upcoming events, searchable by event or city, that leaves out the events the owner already goes to and says so when none are left. Choosing one SHALL open the event drawer on it.

#### Scenario: Owner adds an event

- **GIVEN** the owner is going to no events
- **WHEN** they press "Add event", choose event A and press "Yes, I'm going"
- **THEN** event A appears under their upcoming events

#### Scenario: The list leaves out events the owner already has

- **GIVEN** the owner is going to event A
- **WHEN** they open "Add an event you're going to"
- **THEN** A is not listed

#### Scenario: Owner with nothing upcoming

- **GIVEN** the owner has no upcoming events
- **WHEN** they open their profile
- **THEN** the upcoming group reads "No upcoming events on your profile yet." with an "Add event" button
- **AND** the section does not say "You're going to"

### Requirement: The owner manages an upcoming event

Each of the owner's upcoming cards SHALL have a ⋯ menu with "Edit details" and "Remove". There SHALL be no hide or show and no "Only visible to you" (LAB-3234).

- "Edit details" SHALL open the drawer on that event at "Add your plans".
- "Remove" SHALL ask "Remove <event>?" ("You'll come off the list of people going, and it leaves your profile."). On confirm, it SHALL remove the owner's attendance for that one event and show "Removed <event>."

#### Scenario: Owner removes an event

- **GIVEN** the owner is going to events A and B
- **WHEN** they choose "Remove" on A and confirm
- **THEN** A leaves their profile and its attendee list, and B stays

### Requirement: Owner controls follow the attendance permission

On their own profile, "Add event" and the ⋯ menu SHALL need the permission to mark attendance. A failed change from the ⋯ menu SHALL say so in an error toast and leave the card as it was.

#### Scenario: Owner without the permission

- **GIVEN** the owner cannot mark attendance and is going to event A
- **WHEN** they open their profile
- **THEN** event A's card has no ⋯ menu
- **AND** the section has no "Add event"

#### Scenario: A failed remove

- **GIVEN** the owner is going to event A
- **WHEN** they remove A and the request fails
- **THEN** an error toast says so and A stays on their profile

### Requirement: Owner profile analytics

The owner's actions SHALL record these PostHog events:

- `profile-event-add-clicked`;
- `profile-event-removed`, with `event_uid`.

#### Scenario: Owner removes an event

- **WHEN** the owner removes event A
- **THEN** `profile-event-removed` is recorded with A's uid

### Requirement: One Events section on the team profile

With the event drawer flag on, a team profile SHALL show an Events section in place of the Contributions tiles. It uses the member profile's cards and four-card limit, in one column, every card the section's full width (LAB-3240). When both groups are present, the section SHALL be titled "Events" with the labels "<Team> is going to" and "Contributions"; with one group, it SHALL have no labels and be titled "Events <Team> is going to" or "Past events". The team profile keeps these titles after LAB-3234. With the flag off, the team profile SHALL show the Contributions tiles as today.

#### Scenario: Team with both groups

- **GIVEN** a team whose members are going to two events, and three past team events
- **WHEN** a signed-in member opens the team profile
- **THEN** the section is titled "Events", with "<Team> is going to" and "Contributions"

### Requirement: The team Events section is a link target

The team profile's Events section SHALL carry `id="events"`. Opened with `#events` (the F1 email's Events link), the page SHALL scroll to the section once it is drawn, also when it appears after the page loaded, and SHALL keep it in view while the content above settles, for up to 5 seconds or until the reader scrolls. The section SHALL land just below the whole header stack, on a phone too. With no Events section drawn, the page SHALL open at its top.

#### Scenario: Lead opens the Events link from the email

- **GIVEN** Acme has past events and the flag is on
- **WHEN** its lead opens `/teams/acme?utm_source=activation_email#events`
- **THEN** the page opens scrolled to the Events section, below the site header

#### Scenario: Team with no events

- **GIVEN** Acme has no events and the viewer cannot add one
- **WHEN** they open `/teams/acme#events`
- **THEN** the profile opens at its top

### Requirement: A team's upcoming events come from its members

A team's upcoming events SHALL be the events its current members are going to and show on their profiles. Each card's foot SHALL read "N from <team>", with up to three of those members' faces. The team's own roles at the event (Host, Speaker, Sponsor) SHALL show after the city. The upcoming group SHALL have no menu or empty state. It SHALL be shown to signed-in members only.

#### Scenario: Three teammates going

- **GIVEN** three current members of Lighthouse are going to event A and show it on their profiles, and a fourth hides it
- **WHEN** a signed-in member opens the Lighthouse profile
- **THEN** event A's card reads "3 from Lighthouse"

#### Scenario: Signed-out visitor on a team profile

- **WHEN** a signed-out visitor opens a team profile
- **THEN** the Events section shows past events only

### Requirement: Team leads and admins submit an event from the team profile

With the event drawer flag (`NEXT_PUBLIC_SHOW_EVENT_DRAWER`) and the LabOS event form (`NEXT_PUBLIC_EVENTS_LOCAL_SUBMIT`) on, the team profile's Events section SHALL have "Submit event" in its header for a lead or a Team Admin of that team and for a directory admin, before "Add event". It SHALL open the event form (`/events/submit?team=<team uid>`), whose back control then reads "Back to team" and returns to this team. Nobody else SHALL see it: not a lead or a Team Admin of another team, a regular member or a signed-out visitor. For a team with no events, a lead or admin SHALL still get the section, titled "Events", with "Submit event" and "Add event". The event is not linked to the team; team host and sponsor rules are still to be decided. The link is the only gate: the form itself is open to any signed-in member, as from the events page. With the LabOS event form off, a lead or admin SHALL get "Add event" only.

#### Scenario: A lead of the team

- **GIVEN** a member who leads Lighthouse
- **WHEN** they open the Lighthouse profile and press "Submit event"
- **THEN** the event form opens
- **AND** its "Back to team" returns to the Lighthouse profile

#### Scenario: Anyone else

- **GIVEN** a lead or a Team Admin of another team, a regular member or a signed-out visitor
- **WHEN** they open the Lighthouse profile
- **THEN** the Events section has neither "Submit event" nor "Add event"

### Requirement: Team leads and admins say who from the team is going to an event

With the event drawer flag on, the team profile's Events section SHALL have "Add event" in its header for a lead or a Team Admin of that team (LAB-3816) and for a directory admin (LAB-3488), after "Submit event" when that is shown. It SHALL open "Add an event <team> is going to": the own-profile picker, which leaves out the team's upcoming events and, when none are left, reads "<team> is already on every upcoming event we know of." Choosing an event SHALL open "Who from <team> is going?" in the same dialog: the event's date and city, then one row per current member of the team, sorted by name, with a checkbox, the viewer's row marked "(you)". The members, and the boxes that start checked (the team's members going to that event), come from `GET /v1/teams/:uid/events/:eventUid/attendance`; while that loads the step says "Loading who's going…", and if it fails, "We couldn't load who's going." A member going with a role (host, speaker, sponsor) or an association on that event SHALL be checked and locked: their box can't be unchecked, as this step never removes such rows. "Back" SHALL return to the picker in the same dialog, and choosing an event again starts from that event's list. "Save" SHALL stay off until the selection differs from the loaded one, read "Saving…" while it saves, and send the full list of checked members (`PUT` on the same path): checked members are marked going to that event, unchecked members who were going are removed from that event only. While a save runs, Escape, the backdrop and the close button SHALL NOT close the step. On success the step SHALL close with a toast — "Added 2 people to <event>.", "Removed 1 person from <event>.", "Added 2 people and removed 1 person on <event>." or, when nothing changed, "Saved who's going." — and the profile's events refresh. A failed save SHALL keep the step open with the selection and say "We couldn't save who's going. Your selection is kept. Try again." The member profile's own "Add event" picker keeps its copy.

#### Scenario: A lead adds a teammate to an event

- **GIVEN** a member who leads Lighthouse, and Molly from Lighthouse is going to IPFS Camp
- **WHEN** they press "Add event", choose IPFS Camp, check Ana and press "Save"
- **THEN** the step opened with Molly checked
- **AND** the save sends Molly and Ana
- **AND** a toast reads "Added 1 person to IPFS Camp." and the step closes

#### Scenario: The save fails

- **GIVEN** the "Who from Lighthouse is going?" step with a changed selection
- **WHEN** "Save" fails
- **THEN** the step stays open with the same boxes checked
- **AND** it reads "We couldn't save who's going. Your selection is kept. Try again."

#### Scenario: A member going with a role is locked

- **GIVEN** Sam from Lighthouse is a speaker at IPFS Camp
- **WHEN** a lead opens "Who from Lighthouse is going?" for IPFS Camp
- **THEN** Sam's box is checked and can't be unchecked

#### Scenario: Back to the picker

- **WHEN** a lead presses "Back" in "Who from Lighthouse is going?"
- **THEN** "Add an event Lighthouse is going to" is open again

### Requirement: Demo Day leads a team's Contributions

A team's Contributions SHALL list Demo Day first when the team took part in one. The Demo Day card has the PL gradient ring and a gradient "Demo Day" pill, and links to that Demo Day's page. The team's other past events SHALL follow, newest first. Plain participation SHALL show no role tag.

#### Scenario: Team that took part in a Demo Day

- **GIVEN** a team that took part in a Demo Day in June 2026, and hosted an event in September 2026
- **WHEN** anyone opens the team profile
- **THEN** the first past card is the Demo Day, with the "Demo Day" pill, linking to its Demo Day page
- **AND** the hosted event follows with a "Host" tag

### Requirement: A member sees who can see the sections that are not obvious

On their own profile, four sections SHALL carry a badge right after the section title that says who can see them. The badge is the grey uppercase pill the job board uses for "Only visible to you". Hovering, focusing or tapping the badge SHALL show a short explanation. Other sections SHALL carry no badge, as their audience is clear from context. No badge SHALL render on anyone else's profile, or while the page still shows the public record before the viewer's own fetch lands.

| Section                                                          | Badge                                                 |
| ---------------------------------------------------------------- | ----------------------------------------------------- |
| Profile details (photo, name, teams, role, skills, bio), by name | Public; the explanation says location is members only |
| Investor Profile                                                 | Shared on intro                                       |
| Job search status                                                | Only visible to you                                   |
| CV                                                               | Shared when you apply                                 |

For a Job Aspirant whom the Candidates page lists, the Job search status and CV badges SHALL read "Shown on Candidates" instead, because founders and hiring leads see both there (LAB-3776). The page lists a member who has the `job_aspirant` policy, is not rejected, and whose job search status is not "Not looking". Their explanations SHALL be:

- Job search status: "Founders and hiring leads of PL network teams see this on the Candidates page."
- CV: "Founders and hiring leads can open it on the Candidates page. The teams you apply to can open it too."

For every other member the CV explanation SHALL be "Hidden on your profile from other members. The teams you apply to can open it.": applying lets the leads of that team open the stored CV, and a team with an ATS gets a link to it. No text SHALL say that the CV isn't sent with an application.

The Public badge SHALL match what a logged-out visitor gets: the member record they receive has the photo, name, teams, role, skills and bio, and no location.

#### Scenario: Member opens their own profile

- **GIVEN** a signed-in investor with a CV
- **WHEN** they open their own profile
- **THEN** "Public" sits next to their name, Investor Details shows "Shared on intro", Job search status shows "Only visible to you" next to its title, Your CV shows "Shared when you apply", and no other section has a badge

#### Scenario: Listed Job Aspirant opens their own profile

- **GIVEN** a Job Aspirant who is not rejected and is "Actively looking"
- **WHEN** they open their own profile
- **THEN** Job search status and Your CV both show "Shown on Candidates"

#### Scenario: Job Aspirant turns their search off

- **GIVEN** a Job Aspirant on their own profile
- **WHEN** they choose "Not looking"
- **THEN** Job search status shows "Only visible to you" and Your CV shows "Shared when you apply"

#### Scenario: Member opens someone else's profile

- **WHEN** a signed-in member opens another member's profile
- **THEN** no visibility badge is shown

### Requirement: The job board and the CV upload say the same about a listed Job Aspirant

Wherever the job search status or the CV upload carries a visibility text outside the member profile badges, the text SHALL follow the same rule (LAB-3776).

- The pill beside the job search status in the job board's profile step SHALL read "Shown on Candidates" for a listed Job Aspirant, and "Only visible to you" for everyone else.
- In the job board sign-up (the dialog and the "Your details" step), the pill SHALL read "Shown on Candidates" while no PL team is claimed, because that sign-up creates a listed Job Aspirant. With "I work at a PL network startup" ticked it SHALL read "Only visible to you".
- The line under every CV drop area SHALL read "We read the file to fill in your experience." followed by the CV explanation above for a listed Job Aspirant on their own profile, and by "The teams you apply to can open it." for everyone else.

#### Scenario: Job Aspirant uploads a CV

- **GIVEN** a listed Job Aspirant with no CV
- **WHEN** the CV drop area shows, on their profile or in the job board's profile step
- **THEN** the line under it says that founders and hiring leads can open the file on the Candidates page

#### Scenario: Visitor signs up on the job board

- **WHEN** a visitor opens the job board sign-up
- **THEN** the pill beside Job search status reads "Shown on Candidates"
- **AND** ticking "I work at a PL network startup" changes it to "Only visible to you"

### Requirement: The line under the job search status question says what the status does

Under the job search status question, on the member's own profile, in the job board's profile step and in its sign-up, one line SHALL say what the answer is used for (LAB-3776). It SHALL make no promise about the member's current team, because the Candidates page has no such check.

- For a Job Aspirant (the `job_aspirant` policy), whatever their status: "Used to decide whether to show your profile to founders and hiring leads on the Candidates page."
- For everyone else: "Used to decide whether we suggest you to hiring teams by email." The Candidates page never lists them, but the weekly suggested-candidates email to team leads can name them, and leaves out members who are "Not looking".
- In the sign-up, the first line SHALL show while no PL team is claimed, and the second with "I work at a PL network startup" ticked.

#### Scenario: Job Aspirant picks "Not looking"

- **GIVEN** a Job Aspirant on their own profile
- **WHEN** they choose "Not looking"
- **THEN** the line still says that the answer decides whether the Candidates page shows their profile

#### Scenario: Another member reads the line

- **GIVEN** a member without the `job_aspirant` policy
- **THEN** the line says that the answer decides whether they are suggested to hiring teams by email

### Requirement: A signed-in or signed-out view of another member's profile is recorded

When someone opens `/members/<uid>` of a member, the page SHALL send one `POST /v1/members/<uid>/views` per page load (LAB-3546, data for the M1 "Who viewed your profile" email). A signed-in member sends their token. A signed-out visitor sends no token and the first-party cookie `plVisitorId` (a random UUID, 90 days, created on first use) in the header `X-Visitor-Id` (LAB-3554); with no id, including when the browser does not keep the cookie, the browser sends nothing (LAB-3572). The call SHALL send nothing on the member's own profile, SHALL not run on profile subpages, and SHALL never block, delay, error or sign out the page. Nothing visible changes.

#### Scenario: Member opens another member's profile

- **GIVEN** a signed-in member
- **WHEN** they open another member's profile
- **THEN** one view is recorded for that profile and the page shows no change

#### Scenario: Signed-out visitor

- **WHEN** a signed-out visitor opens a profile
- **THEN** one view is sent with `X-Visitor-Id` and no token

#### Scenario: Signed-out visitor whose browser blocks cookies

- **GIVEN** a signed-out visitor whose browser does not keep the `plVisitorId` cookie
- **WHEN** they open a profile
- **THEN** no view is sent and the page loads as before

#### Scenario: Own profile

- **WHEN** a member opens their own profile
- **THEN** no request is sent

### Requirement: Member viewers page access

`/members/<uid>/viewers` (LAB-3547, the M1 email's "See who viewed you") SHALL be a 404 while `NEXT_PUBLIC_SHOW_MEMBER_VIEWERS` is `false` (on by default). A signed-out visitor SHALL go to sign-in and come back, keeping only the `utm_*` fields. The page SHALL fetch `GET /v1/members/<uid>/viewers` on the server with the visitor's token and show the list only on a 200 (that member only; directory admins get 403). An API 404 SHALL be a 404. The page SHALL be `noindex`; its title names no one.

#### Scenario: Another member opens the page

- **GIVEN** a signed-in member who is not Alex
- **WHEN** they open Alex's viewers page
- **THEN** they see "Only Alex can see who viewed their profile." and no viewer

#### Scenario: Signed-out visitor from the email

- **WHEN** a signed-out visitor opens `/members/<uid>/viewers?utm_campaign=m1`
- **THEN** they go to sign-in and come back to the same page with the utm fields

### Requirement: Member viewers page content

The page SHALL be built like the team viewers page (no design of its own) with member copy: "Who viewed your profile", "{N} members viewed your profile in the last 30 days." (window from `windowDays`), the heading "{N} viewers · last 30 days" (no role-mix line on the page; the M1 email keeps it), one row per viewer (name, Investor tag, role · team, views, last viewed) linking to their profile, and the counting note. With no viewer it SHALL say "When signed-in members open your profile, they show up here."

#### Scenario: Alex has three viewers

- **WHEN** Alex opens their viewers page with three viewers
- **THEN** they see "3 members viewed your profile in the last 30 days." and three rows, latest view first

### Requirement: Member viewers outside the network

When the API's `outsideNetwork.count` (V, signed-out visitors, LAB-3555) is above 0, the line SHALL read "{M} members and {V} visitors outside the network viewed your profile in the last 30 days." with M = `total` - V (singular for 1; with M = 0 only the visitors part), the heading SHALL count `total`, and one row SHALL follow the member rows (no empty line). With V = 0 the page SHALL read as before. An API without `outsideNetwork` SHALL read as V = 0.

#### Scenario: One member and two visitors

- **WHEN** Alex has one member viewer and two signed-out visitors
- **THEN** they see "1 member and 2 visitors outside the network viewed your profile in the last 30 days." and "3 viewers · last 30 days"

#### Scenario: Only visitors

- **WHEN** Alex has no member viewer and four signed-out visitors
- **THEN** the line reads "4 visitors outside the network viewed your profile in the last 30 days." and the empty line is not shown

### Requirement: Member viewers outside-network row and note

The row SHALL show a neutral person avatar, "{V} visitors outside the network" ("1 visitor outside the network"), "Viewed without signing in, so names aren't shown." and "Last visit {time}" from `outsideNetwork.lastViewedAt` (left out when there is no date). It SHALL name nobody and SHALL not be a link or a button. With V above 0 the note SHALL read "Everyone who opened your profile is counted, signed in or not. Someone who came back counts once."

#### Scenario: Visitors row

- **WHEN** Alex has 12 signed-out visitors, the latest a day ago
- **THEN** the last row reads "12 visitors outside the network", "Viewed without signing in, so names aren't shown." and "Last visit 1 day ago", and it opens nothing
- **AND** the note no longer says only signed-in members are counted

### Requirement: Member viewers missing-fields card

The page SHALL show "Missing from your profile" with only the empty fields the API lists, in the order Bio, Skills, Office hours, and SHALL skip keys it does not know. With no empty field it SHALL show no card. "Keep your profile up to date" SHALL link to the member's own profile, where each section has its edit.

#### Scenario: Nothing is missing

- **WHEN** the API lists no missing field
- **THEN** the page shows no "Missing from your profile" card

### Requirement: Member viewers page analytics

The page SHALL send `member-viewers-page-viewed` once per load (`memberUid`, `viewerCount`, `investorCount`, `missing`, `utm_source`, `utm_campaign`), `member-viewers-member-clicked` on a row (`memberUid`, `viewerUid`, `position`, `isInvestor`) and `member-viewers-update-profile-clicked` on the card button (`memberUid`, `missing`). No event SHALL carry a name. The 403 and error states SHALL send no event.

#### Scenario: Alex opens the page from the email

- **WHEN** Alex opens the page from the M1 email
- **THEN** one `member-viewers-page-viewed` goes out with `utm_campaign` `m1` and no names

### Requirement: The agent link opens the agent on the own profile

`/members/<uid>?agent=profile` (the M1 email's agent link, LAB-3547 R8; the parameter is the lead's assumption for open question 4) SHALL open the LabOS agent once with `{ page: 'profile', label: 'Your profile' }`, the composer prefilled with "Update my profile: " (the text of the "Update my profile" prompt chip; the member adds what to update and sends it) and `entryPoint` `activation-email`, when the signed-in member is that member and has agent access (`useLabosAgentAccess`). Then it SHALL drop `agent` from the address bar and keep the other params. On another member's profile it SHALL not open the agent.

#### Scenario: Alex follows the agent link

- **GIVEN** Alex is signed in and has agent access
- **WHEN** Alex opens `/members/<alex uid>?agent=profile`
- **THEN** the agent opens with the chip "Your profile", and a reload shows the plain profile

#### Scenario: Someone else's profile

- **WHEN** a member opens `/members/<other uid>?agent=profile`
- **THEN** the agent does not open

### Requirement: Profiles and teams a visitor might like

A member profile SHALL show "Similar member profiles" and a team profile "Teams you might like" (LAB-3731): up to three rows, in the order `GET /v1/members/:uid/suggestions` or `GET /v1/teams/:uid/suggestions` gives them. The page SHALL read the list on the server without a token, so signed-in and signed-out visitors see the same rows and the links are in the first HTML response. A row SHALL have an image, the name, and a subtitle of at most two lines, left out when it is empty. The name SHALL be a link to `/members/<uid>` or `/teams/<uid>` that opens in the same tab. A member's image is round, with the default avatar when there is none; a team without a logo SHALL show its initials.

#### Scenario: Suggestions without JavaScript

- **GIVEN** a team with three suggested teams
- **WHEN** a client without cookies requests `/teams/<uid>` and reads the HTML without running scripts
- **THEN** the HTML has a link to each of the three teams under "Teams you might like"

#### Scenario: Signed-in viewer

- **GIVEN** a member with three suggested members
- **WHEN** a signed-in member opens that profile
- **THEN** they see the same three rows as a signed-out visitor

#### Scenario: Card titles (LAB-3788)

- **WHEN** a visitor opens a member profile with suggestions, below 960px or at 960px and wider
- **THEN** the card title and its accessible name are "Similar member profiles"
- **AND** a team profile still shows "Teams you might like"

### Requirement: Suggestion card events (LAB-3798)

The app SHALL send `profile-suggestions-viewed` when 50% or more of a card with rows stays in the viewport for 1 second without a break. A drop below 50% or an unmount SHALL stop that second, and the next time in view SHALL start it again. Clicks SHALL NOT wait for it. Send it at most once per card kind per profile page on one page load. A hidden copy of the card for another screen width SHALL NOT send it. The app SHALL send `profile-suggestion-clicked` when the visitor opens a suggested name. A data attribute SHALL mark the name links, and no other link SHALL count.

The view event SHALL send `kind` (`member` or `team`), `item_count` and `is_authenticated`. The click event SHALL also send `position`, which starts at 0. `is_authenticated` SHALL follow the `userInfo` cookie that the server reads, also before the client user store fills. The app SHALL NOT send the suggested uid, member fields or profile content. The links SHALL stay in the server HTML. A small client part SHALL only watch the card. The Follow button SHALL keep its own event and SHALL NOT send a suggestion click.

#### Scenario: Card below the fold

- **GIVEN** a profile with suggestions below the fold
- **WHEN** the page opens
- **THEN** no view event goes out
- **AND** one view event goes out when the visitor scrolls the card into view

#### Scenario: Card in view only while the page loads

- **GIVEN** a member profile on a phone, where the card is in view at the start
- **WHEN** the profile content moves the card out of view before 1 second
- **THEN** no view event goes out

#### Scenario: Name click

- **WHEN** a visitor opens the second suggested name
- **THEN** one click event goes out with `position: 1`

### Requirement: No suggestions, no card

With an empty list, the profile SHALL render as it does without the card: no title, no empty box, and no right column opened for it. An error, an answer of another shape, or no answer in time SHALL count as an empty list, and SHALL NOT be cached. The page SHALL ask for the list beside its other server reads and stop waiting 1.5 seconds after the last of them, and 8 seconds after the start at the latest; it SHALL then end the request. A signed-in viewer's member page has no other server read, so it waits 1.5 seconds. When the profile itself cannot be read on the server, the page SHALL NOT wait for the list; a member page SHALL keep a list that has already arrived, because the browser may still load the profile.

#### Scenario: The suggestions API is down

- **GIVEN** `GET /v1/teams/:uid/suggestions` fails or hangs
- **WHEN** a visitor opens the team profile
- **THEN** the profile renders without the card, not the error page

#### Scenario: Busy servers

- **GIVEN** a crawler loads many profiles at once, a profile's other reads take 3 seconds and its suggestions 4 seconds
- **WHEN** the page renders for a signed-out visitor
- **THEN** the HTML has the card with its links, 1 second later than without it

#### Scenario: Only the suggestions are slow

- **GIVEN** a profile's other reads take 0.2 seconds and the suggestions never answer
- **WHEN** the page renders for a signed-out visitor
- **THEN** it is ready after about 1.7 seconds, without the card

#### Scenario: The server cannot read the member

- **GIVEN** the server's member read fails after 0.3 seconds, and the suggestions have already arrived
- **WHEN** a signed-out visitor opens the profile and their browser then loads it
- **THEN** the page came without any wait for suggestions, and the profile shows the card

### Requirement: Where the suggestions card sits

From 960px, the card SHALL be in the right column: on a member profile after Relationship and the team news card and before "Book with other"; on a team profile under the news panel. A profile with suggestions SHALL have the right column also when nothing else is in it, signed out included. While both columns do not fit at full width, the main column SHALL narrow so that both stay on screen, and nothing in it SHALL leave its card. Beside the card, a team's name SHALL take up to two lines, with its badges under it when they do not fit beside it; without suggestions it takes one line. On a team profile the right column is sticky under the site header (its measured height, with any bar above the navbar) and, with the card under the news panel, SHALL be no higher than the window: at the top of the page its cards, when they fit, end at least 16px above the window's bottom, and while the page is scrolled a column that does not fit is cut 16px above it. The card keeps its height and the news list scrolls in what is left, so both cards are whole while there is room. With two news stories or more the news panel SHALL NOT get lower than 350px, so a story and its links "View all news" and "All network updates" stay in it. When both cards do not fit then, the column SHALL scroll on its own, apart from the page (LAB-3777). At the end of the news list the wheel SHALL go on to the column, and at the end of the column to the page. The column SHALL NOT change the width of its cards when it scrolls. Below 960px, the card SHALL be the last block of a member profile, after Repositories, and stand under the news panel on a team profile. The width SHALL be decided by CSS alone, so the card does not move after the page loads. While a member edits one section, the card at the end of the column SHALL step back with the other sections.

#### Scenario: Signed-out visitor, team without news

- **GIVEN** a team with no news and three suggested teams
- **WHEN** a signed-out visitor opens the team profile at 1440px
- **THEN** the right column shows only "Teams you might like"

#### Scenario: A 1024px screen

- **WHEN** a visitor opens a member profile with suggestions at 1024px, or a member opens their own, or a signed-in viewer opens one with office hours
- **THEN** the whole profile column and the whole card are on screen, and neither covers the other, also while a section is being edited

#### Scenario: Both cards fit

- **GIVEN** a team with ten news stories and three suggested teams
- **WHEN** a signed-in member with a bar above the navbar opens the team profile in a window 1920px wide and 867px high
- **THEN** the whole suggestions card is on screen without scrolling, and the news list scrolls in its panel

#### Scenario: A low window

- **GIVEN** a team with ten news stories and three suggested teams
- **WHEN** a visitor opens the team profile in a window 1534px wide and 694px high
- **THEN** the news panel with both its links and the top of the suggestions card are on screen, and the last suggested team is reached by scrolling the column, with the page where it was

### Requirement: Follow on a suggested team

A suggested team's row SHALL have a Follow button; a suggested member's SHALL NOT. Signed out, Follow SHALL open sign-in and follow nothing. Signed in, it SHALL follow the team at once and read "Following", disabled: this card has no unfollow. If the follow is not saved, the button SHALL go back to "Follow". A team the member already follows, also one followed elsewhere a moment ago, SHALL read "Following". The card asks for the member's follows each time it appears and shares the answer with Home and the job drawer: a failed answer SHALL NOT remove a follow already known, and a follow made while the answer is on its way SHALL stay. The change of label SHALL NOT move anything. A follow is recorded as on other surfaces, with the source `profile-suggestions`.

#### Scenario: Already followed

- **GIVEN** a signed-in member who follows Storacha
- **WHEN** they open a team profile that suggests Storacha
- **THEN** its row reads "Following"

#### Scenario: The follows cannot be read again

- **GIVEN** a signed-in member whose row for Storacha reads "Following"
- **WHEN** they open another team profile that suggests Storacha and `GET /v1/members/me/following/teams` fails
- **THEN** the row still reads "Following"

#### Scenario: Signed out

- **WHEN** a signed-out visitor presses Follow on a suggested team
- **THEN** sign-in opens and the team is not followed

### Requirement: Inactive teams are disabled items in the Teams section

The Teams section of a member profile SHALL show each team of `inactiveTeamMemberRoles` after the active teams, muted, with its logo, name, role and an "Inactive" badge. The item SHALL have no link, no "Primary Team" badge and no edit button, and SHALL NOT take keyboard focus. The number in the section title SHALL count active and inactive teams. Who sees the section does not change: the owner and approved members.

#### Scenario: A viewer tries to open an inactive team

- **GIVEN** a profile with one active and one inactive team
- **WHEN** an approved viewer clicks, taps or tabs through the Teams section
- **THEN** the active team opens its team page
- **AND** the inactive team stays visible, opens nothing and gets no focus

#### Scenario: A member with only inactive teams

- **GIVEN** a member whose only team is inactive
- **WHEN** an approved viewer opens the profile
- **THEN** the Teams section shows that team and does not show "Not provided"

### Requirement: Inactive projects are disabled items in Project Contributions

The Project Contributions section SHALL show a contribution to a project with status `INACTIVE` in its usual place, muted, with an "Inactive" badge and no link. The item itself SHALL NOT take keyboard focus. The owner and directory admins SHALL keep the edit button of the contribution. A deleted project SHALL stay hidden.

#### Scenario: A viewer tries to open an inactive project

- **GIVEN** a profile with contributions to one active and one inactive project
- **WHEN** an approved viewer clicks, taps or tabs through the section
- **THEN** the active project opens its project page
- **AND** the inactive project stays visible, opens nothing and gets no focus

#### Scenario: The owner edits a contribution to an inactive project

- **GIVEN** the owner views their own profile with a contribution to an inactive project
- **WHEN** they use the edit button of that item
- **THEN** the contribution edit form opens
