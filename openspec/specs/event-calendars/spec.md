# event-calendars Specification

## Purpose

TBD - created by archiving change lab-3666-event-calendars. Update Purpose after archive.

## Requirements

### Requirement: Event calendars are behind a flag

Event calendars SHALL show only when the build flag `NEXT_PUBLIC_SHOW_EVENT_CALENDARS` is `true` (LAB-3663). With it off, All Events SHALL look and behave as before: no view header, no Subscribe, no "Your calendars" card, no "Save as calendar" and no calendar modal, and the page SHALL NOT call the calendars API.

#### Scenario: Flag off

- **GIVEN** a build without `NEXT_PUBLIC_SHOW_EVENT_CALENDARS`
- **WHEN** a signed-in member opens `/events/all?focus=FA3`
- **THEN** the page shows no view header and no "Your calendars" card

### Requirement: A calendar is a named set of filters

A calendar SHALL keep focus areas, cities, hosts and topics, with All Events' rule: any value within one list, every list together. Its number of upcoming events and its next date SHALL be counted in the browser over the live and upcoming events All Events has, with All Events' own filter, so the numbers always equal the page's (case ignored, every co-host counted). The backend does not count. Two calendars' filters SHALL be the same when each list holds the same values, order and case ignored.

#### Scenario: Same count as the page

- **GIVEN** a calendar of Neurotech in Berlin
- **WHEN** its count shows in "Your calendars"
- **THEN** it equals the count `/events/all?focus=FA4&city=Berlin` shows

### Requirement: Calendar addresses

The calendars pages SHALL be `/events/calendars`, `/events/calendars/focus-areas/<slug>` (`digital-human-rights`, `economies-governance`, `ai-robotics`, `neurotech`) and `/events/calendars/<uid>`. Every link to them SHALL come from one module (`services/events/calendar-routes.ts`).

#### Scenario: A focus area's page

- **WHEN** a member presses "Open AI & Robotics's page"
- **THEN** it opens `/events/calendars/focus-areas/ai-robotics`

### Requirement: Follow

A signed-in member SHALL be able to follow a focus area, a city or another member's shared calendar with "Subscribe" (a bell while calendars notify, else a plus), which reads "Subscribed" (a grey tick) while they follow it; a second press unfollows. Every visible text about calendars SHALL say subscribe, never follow (LAB-3705); the API, the code and the analytics keep "follow", and so does Follow outside calendars (teams, members, gatherings, news). The button's accessible name SHALL be "Subscribe to <name>" or "Subscribed to <name>". The change SHALL show at once and SHALL be undone, with the toast "Could not update your calendars. Try again.", when the API refuses it. A follow SHALL toast "You're subscribed to <name>.", and while calendars notify also "You'll get notified about new events and changes." It SHALL have "Show" on All Events' List (see "Subscribe motion"). A city SHALL count as followed whatever its case, and "Your calendars" SHALL show the spelling the API stored. Signed out, "Subscribe" SHALL open the sign-in prompt.

A text SHALL promise a notice only while calendars notify, and the weekly email only while calendars email (see "Calendar notifications switch"). What a member gets SHALL be said before they act (LAB-3714, LAB-3705): on the Calendars page, in the calendar modal, and in the header card of a calendar's page that has Subscribe. All Events' focus area and city headers SHALL NOT carry the line, since it would push the event list down. "Your calendars" lists calendars, not their events, so no text SHALL say the events show there.

While a calendar write (create, edit, delete, follow, unfollow) is in flight, the member's calendars and follows SHALL NOT be reloaded, so a button never shows the state from before the press; they SHALL be reloaded once the write settles.

#### Scenario: Follow on the Calendars page holds

- **GIVEN** the member's calendars were loaded a while ago
- **WHEN** they press "Subscribe" on AI & Robotics and it joins "Your calendars" before the API answers
- **THEN** the button reads "Subscribed" throughout, never "Subscribe" again

#### Scenario: A failed follow

- **GIVEN** the API is down
- **WHEN** a member presses "Subscribe" on Neurotech
- **THEN** the button reads "Subscribed", then "Subscribe" again, with the error toast

### Requirement: Calendar notifications switch

The Calendars pages and All Events SHALL read `GET /v1/irl/calendar-notifications` (`{ "inApp": boolean, "email": boolean }`) on the server, for every request, with no token (LAB-3705, LAB-3751). A backend without the route (404) SHALL count as both off. Any other failure, an answer slower than 1.5 seconds or a body without both booleans SHALL be unknown, never off. "Calendars notify" below means `inApp` is true; "calendars email" means `inApp` and `email` are both true. `email` alone SHALL change nothing. There SHALL be no build flag for it.

While the switch is unknown, no text SHALL promise notices or emails, and none SHALL say that they do not come. The Calendars page's line SHALL be "Subscribe to a calendar to keep it in Your calendars and open it any time.", the calendar modal's "Pick what it shows.", and a calendar page's note "Subscribing keeps this calendar in Your calendars.", which the owner's page SHALL NOT have, since their calendar stays there either way. The empty states SHALL have the words for calendars that do not notify. Subscribe SHALL have a plus and SHALL stay on the owner's own calendars, there SHALL be no intro, and the toast SHALL add nothing after "You're subscribed to <name>.".

When the server's answer is unknown, the browser SHALL read the switch once after the page opens, and the page SHALL then follow that answer. When that read fails too, the switch SHALL stay unknown: no retry, and no read again on focus or reconnect. A known answer from the server SHALL NOT be read again by the browser. When the server's read fails on a refresh of an open page, the page SHALL keep its last known answer without asking, and an answer from the server SHALL win over one the browser read before it.

Every text that says what a calendar gives, the bell and the intro SHALL follow that one answer together: the Calendars page's line and empty state, the calendar modal, a calendar page's note, the "You're subscribed" toast and the empty line of "Your calendars" on All Events (LAB-3751, see the events spec). One exception: the edit modal of a calendar whose owner turned its notices off (see "Edit and delete a calendar").

The answer changes words, the bell and the intro, not the look: the Calendars page's blue wash and its empty-state block (icon, title, text) SHALL show whatever the switch.

While calendars email (LAB-3751), the texts that promise notices SHALL also promise the weekly email, in the words of `calendarTexts` in `services/events/calendars.ts` (the page line below, for one), but the empty line of All Events' "Your calendars" card, which keeps its notices-only words (events spec), and the intro's "Subscribe to get notified" step SHALL end with "You’ll also get a weekly email, and events coming up soon right away." While they do not, no text SHALL mention an email, and the texts for calendars that do not notify SHALL keep "You won't get emails".

The "You're subscribed" toast SHALL drop the email part once the member's own setting has loaded with all event emails off (see "Event Calendars in email preferences" in the settings spec); the other texts SHALL follow the switch alone. The member's setting SHALL be read only while calendars email, and a change of the switch SHALL change words only, never remount the page.

#### Scenario: Switched on

- **GIVEN** the API answers `{ "inApp": true, "email": false }`
- **WHEN** a member opens the Calendars page
- **THEN** Subscribe has a bell, the texts say they get notified, and none mentions email

#### Scenario: Switched on with the weekly email

- **GIVEN** the API answers `{ "inApp": true, "email": true }`
- **WHEN** a member opens the Calendars page with the intro closed
- **THEN** the line says "Subscribe to a calendar to get notified about its new events and changes to existing ones, and a weekly email with them. Find one below, or create your own."

#### Scenario: A member who turned event emails off subscribes

- **GIVEN** the API answers `{ "inApp": true, "email": true }` and the member turned all event emails off
- **WHEN** they press Subscribe on Neurotech
- **THEN** the toast says "You're subscribed to Neurotech. You'll get notified about new events and changes." and the page line still promises the weekly email

#### Scenario: The email switch alone

- **GIVEN** the API answers `{ "inApp": false, "email": true }`
- **WHEN** a member opens the Calendars page
- **THEN** the page is as with both off: a plus on Subscribe, no intro, and the line says "You won't get emails about new events."

#### Scenario: The API is down

- **GIVEN** the switch's request fails or takes more than 1.5 seconds, and the browser's own read fails too
- **WHEN** a member opens the Calendars page
- **THEN** the page opens with a plus on Subscribe, no intro, the line "Subscribe to a calendar to keep it in Your calendars and open it any time.", and no text about notices or emails

#### Scenario: A refresh cannot read the switch

- **GIVEN** an open page where the browser read the switch as off and a later refresh read it on the server as on
- **WHEN** the next refresh fails to read it
- **THEN** the page keeps the texts of a switch that is on, with no request from the browser

#### Scenario: Only the server's read failed

- **GIVEN** the server's read of the switch timed out and the API answers the browser `{ "inApp": true, "email": true }`
- **WHEN** a member opens the Calendars page
- **THEN** it opens with the neutral line, then shows the texts, the bell and the intro of a switch that is on, after one request

### Requirement: The owner's Subscribe

While calendars notify, the owner SHALL have Subscribe / Subscribed on their own calendar (LAB-3751): on its page, before Edit, and in "Your calendars" on the Calendars page. It SHALL say whether they get notices about it, which they do until they turn it off. A press SHALL change only the button: no "You're subscribed" toast and no motion, and the calendar SHALL stay in "Your calendars" once. A refused press SHALL be undone as any follow is.

While calendars are known not to notify, the owner SHALL have no Subscribe. While the switch is unknown they SHALL keep it.

#### Scenario: Turned off and on again

- **GIVEN** calendars notify and a member has the calendar "Lisbon AI"
- **WHEN** they press "Subscribed" on it, then "Subscribe"
- **THEN** the button reads "Subscribe", then "Subscribed", no toast shows, and "Your calendars" lists "Lisbon AI" once
- **AND** `events-calendar-unfollowed`, then `events-calendar-followed`, are recorded with `is_owner` = true

#### Scenario: Calendars do not notify

- **GIVEN** the switch is off
- **WHEN** the owner opens their calendar
- **THEN** it has Edit, Delete and, unless it is Private, Share; no Subscribe and no line about it

### Requirement: Notices about calendar events

A notice about an event in a member's calendars SHALL show among the updates as "Events", with the API's title, text and link (LAB-3751). `/events/all?event=<uid>` SHALL open that event and `/events/calendars` the Calendars page. A notice that links to an event SHALL be read once it is pressed or its event is open on All Events; All Events alone, or with another event open, SHALL leave it unread.

#### Scenario: All Events is open

- **GIVEN** unread notices about two events
- **WHEN** the member opens All Events, then one of the two events
- **THEN** both stay unread, then only that event's notice is read

### Requirement: Calendars intro

While calendars notify, the Calendars page SHALL show an intro card under its title, in place of the line, until it is closed once in this browser (LAB-3705; kept in localStorage, which signing in clears). It SHALL follow the prototype's CalendarsIntro: a picture, a title, a text, a dash per step that opens it, "Next", then "Got it" on the last step; "Got it" and "Close introduction" close it. The server's HTML SHALL have the line and not the intro.

Its steps SHALL be "Welcome to Calendars", "Subscribe to get notified", "Find them next to the events" and "Make your own". Closed, the focus SHALL go to the page's title.

As it opens and at each step, the picture's front sheet SHALL fade in while it rises 10px (320ms) and the title and text while they rise 4px (240ms), with the prototype's easing; nothing else on the card SHALL move. With reduced motion on, both SHALL be in place at once.

#### Scenario: Closed once

- **GIVEN** a member who pressed "Got it" or "Close introduction"
- **WHEN** they open the Calendars page again in the same browser
- **THEN** the page shows its line and no intro

#### Scenario: The next step with reduced motion

- **GIVEN** a member whose system asks for reduced motion
- **WHEN** they press "Next" in the intro
- **THEN** the next step's picture and text are there at once and nothing moves

### Requirement: Subscribe motion

A new subscription, or a calendar just created, SHALL be shown joining "Your calendars" with the prototype's motion (events-page-redesign, LAB-3705) on All Events' "Your calendars" card. After a pointer press, a chip with the row's marks and name SHALL fly from the pressed button into the row, which opens empty while it flies. Landed, the card SHALL light up and fade back, its row SHALL lift and its bell SHALL ring. With the row off screen the chip SHALL fade out at the edge it is behind and the row SHALL grow in; after a keyboard press the row SHALL grow in with no chip.

"Show" in the toast SHALL close it, scroll to "Your calendars" and play the highlight again; when the subscription has since been taken back, nothing SHALL light up. "Show" SHALL have a visible keyboard focus ring. On a phone the toast SHALL fit the screen, with "Show" and its ✕ visible, however long the name. The Calendars page and a calendar's own page SHALL have neither the motion nor "Show".

The motion SHALL NOT hold up the API call or the toast, and the row's content SHALL show even if a flight never ends. When the API refuses the follow, or the member takes it back, the chip SHALL go and nothing SHALL be marked as new. With reduced motion on, nothing SHALL fly, grow, lift, ring or scroll smoothly: the row is there at once, and a still tint marks it for a moment.

#### Scenario: Subscribe on All Events

- **GIVEN** a member with no calendars on All Events, with "Your calendars" in view
- **WHEN** they click "Subscribe" on Neurotech in that card (LAB-3808)
- **THEN** a "Neurotech" chip flies into "Your calendars", the card lights up, and the toast has "Show"

#### Scenario: Your calendars is off screen

- **GIVEN** a member on a phone who subscribed in "Your calendars" and scrolled past it
- **WHEN** they press "Show" in the toast
- **THEN** the page scrolls to "Your calendars" and the new row lights up again

#### Scenario: Reduced motion

- **GIVEN** a member whose system asks for reduced motion
- **WHEN** they subscribe to Neurotech
- **THEN** Neurotech is in "Your calendars" at once and nothing flies

### Requirement: Create a calendar

The calendar modal SHALL follow the prototype's CreateCalendarModal (events-page-redesign): "Create a calendar", then "Pick what it shows. You’ll get notified about its new events and changes." while calendars notify, "Pick what it shows." alone while the switch is unknown, else "Pick what it shows." and under it "Saves these filters as a calendar in Your calendars. Open it to see matching events. You won't get emails about new ones.", a required name, an optional description, focus area, city and host pills (every city with a live or upcoming event and the six busiest hosts, then "All N hosts"), a search above the city and the host pills (see "Search any city or host"), topic pills only when it opens with topics, and "Who can see it": Private (the default), Members, Anyone with the link. The footer SHALL say "N upcoming events match" (counted as above), "No upcoming events match yet" when the filters match none, or "Pick at least one filter". "Create calendar" SHALL stay disabled until there is a name and a filter; a calendar that matches no upcoming event SHALL be saved like any other.

A pill SHALL hold a long name by wrapping it inside the pill (at least 28px high, never wider than its row, corners 14px), and a short one SHALL keep its size.

City and host pills SHALL be in this order: values picked from the search (newest first), the calendar's own saved values, then the busiest. A press SHALL NOT move a pill, and a value from the search or the saved calendar SHALL stay listed once unpicked, until the modal closes. A group with no pills SHALL say "No cities with upcoming events yet. Search for any city that has had one." or "No hosts with upcoming events yet. Search for a past host, or any member or team."

It SHALL open empty from "Create a calendar", or with the page's focus areas, cities, hosts and topics from "Save as calendar". Created, it SHALL close, toast as a follow does and show in "Your calendars" without a reload. A 400 SHALL show the API's one line in the modal, which stays open; any other failure SHALL show "Could not save the calendar. Try again."

#### Scenario: Name and filter needed

- **GIVEN** the modal opened empty
- **WHEN** the member types a name and picks no filter
- **THEN** "Create calendar" is disabled and the footer says "Pick at least one filter"

#### Scenario: Nothing upcoming

- **GIVEN** a city with only past events
- **WHEN** the member picks it, types a name and presses "Create calendar"
- **THEN** the footer said "No upcoming events match yet" and the calendar is saved

### Requirement: Search any city or host

The calendar modal's Cities and Hosts SHALL each have a search field above the pills (LAB-3713), "Search cities" and "Search hosts, members or teams". Its dropdown SHALL be open exactly while the field has text; the pills SHALL stay as they are. The search SHALL find:

- cities and hosts of any visible event, past ones too (`GET /v1/irl/events/facets`, asked once while the modal is open and the member is signed in, kept 5 minutes), and of the live and upcoming events the page has; a city SHALL show as All Events shows it ("new york" is "New York"), and a stored value that is no city there SHALL be left out;
- for hosts, also directory members and teams (as "Host name suggestions" on Submit Event: from 2 characters, after a 300 ms pause, only the answer for the text in the field).

A pick SHALL come from the list only: typed text SHALL never be saved, and SHALL be cleared by a pick, a press outside, or focus leaving the field. A pick SHALL save the name alone. After a row is picked by a click, the modal SHALL ignore any click within 500 ms and 24 px of it (a second tap on what lies under the closed list), once and without extending the window; a pick by Enter, and a click with no pointer (detail 0), SHALL neither start nor meet it. One name, trimmed and ignoring case, SHALL be one row; a name over 120 characters SHALL be left out.

Rows SHALL be ranked: the same name, a name that starts with the text, a word that starts with it, then any that holds it; ties by upcoming events, all events, then A to Z. Accents SHALL be ignored when searching. Hosts of events SHALL come first (at most 8), then the directory's other members and teams (at most 8). A row SHALL say "N upcoming", or "N past events" with none upcoming; a host in the directory also "Team", the member's team or "Member", or "N profiles" when several share the name. A picked value SHALL have a check, and picking it again SHALL NOT remove it.

The first row SHALL be highlighted; Up and Down SHALL wrap, Enter SHALL pick the highlighted row and do nothing without rows, and Escape SHALL clear the text and only then, on a second press, close the modal. A press on the modal's backdrop with text in a search SHALL only clear the text (the next press closes the modal); a press on the backdrop with no text, "Close" and "Cancel" SHALL close it at once, and a held-back close SHALL never outlive its press (any key, or the click, ends it). The modal SHALL scroll so the whole dropdown shows. On a phone the modal SHALL keep room under its fields, from the first focus in a search until it closes, so the dropdown can scroll clear of the keyboard and nothing moves under a second tap.

While a lookup runs the dropdown SHALL say so under the rows it has; when one fails it SHALL say which, with "Try again" kept in sight at the bottom of the dropdown while its rows scroll, and the modal SHALL work as without it. "No results" SHALL show only when every lookup has answered.

A list SHALL hold at most 20 cities and 20 hosts. At 20 the field SHALL be read-only, unpicked pills SHALL do nothing, and a line SHALL say "A calendar can have up to 20 cities. Remove one to add another." (or hosts). A value SHALL count once however it is spelled (ignoring case), and a calendar that opens with more than 20 SHALL say how many to remove: "Remove 3 to add another." for 22. Only the city and host pills SHALL wait; focus and topic pills SHALL stay free.

#### Scenario: A city with only past events

- **GIVEN** New York has had events and has none coming
- **WHEN** a member types "new y" in "Search cities" and presses Enter
- **THEN** New York is the first city pill, picked, and the calendar can be saved

#### Scenario: A team that never hosted

- **GIVEN** a directory team with no events
- **WHEN** a member searches its name in Hosts and picks it
- **THEN** it is a picked host pill, and the calendar is saved with its name

#### Scenario: Typed, not picked

- **WHEN** a member types "Atlantis" in "Search cities" and presses "Create calendar"
- **THEN** the calendar is saved without it

#### Scenario: The list of past cities fails

- **GIVEN** the facets endpoint answers an error
- **WHEN** a member types "ber"
- **THEN** the cities with upcoming events that match show, then "Could not load past cities." and "Try again"

### Requirement: Edit and delete a calendar

The owner SHALL be able to edit a calendar in the same modal, search included, titled "Edit calendar", with the same text under the title (but while calendars notify and the owner has turned the calendar's notices off, as their list says now, only "Pick what it shows.") and "Save changes", which SHALL stay disabled until something changed and SHALL send only what changed (an emptied description is cleared). Saved, it SHALL toast "Saved <name>.". The edit modal SHALL have "Delete calendar", which SHALL ask "Delete <name>?" / "People who subscribe to it lose it from their calendars." with Cancel and Delete; Escape SHALL close that question only. Deleted, the calendar SHALL leave "Your calendars", and a toast SHALL say "Deleted <name>.".

#### Scenario: Delete asks first

- **WHEN** the owner presses "Delete calendar"
- **THEN** "Delete <name>?" shows, and Cancel keeps the calendar and the modal

### Requirement: Event calendars analytics

The page SHALL record `events-calendar-created` (`source`: `card`, `header`, `chips` or `calendars-page`; `visibility`; `focus_count`, `city_count`, `host_count`, `topic_count`), `events-calendar-edited` (`visibility` and the counts), `events-calendar-deleted`, `events-calendar-followed` and `events-calendar-unfollowed` (each with `type`: `FOCUS_AREA`, `CITY` or `EVENT_CALENDAR`), and `events-calendar-save-opened` (`from`: `header` or `chips`) for a signed-in member. Presses in "Your calendars" SHALL record `events-side-card-clicked` with `card` = `calendars`, but Subscribe there only `events-calendar-followed`. No event SHALL carry a calendar's name or filter values.

#### Scenario: Save opened from the chips

- **WHEN** a signed-in member presses "Save as calendar" beside "Clear all"
- **THEN** `events-calendar-save-opened` is recorded with `from` = `chips`

### Requirement: Calendars pages are behind the flag

With `NEXT_PUBLIC_SHOW_EVENT_CALENDARS` off, `/events/calendars`, `/events/calendars/focus-areas/<slug>` and `/events/calendars/<uid>` SHALL answer not found, and their metadata SHALL be the site's default.

#### Scenario: Flag off

- **GIVEN** a build without the flag
- **WHEN** anyone opens `/events/calendars/focus-areas/neurotech`
- **THEN** the page is not found

### Requirement: The Calendars page

`/events/calendars` SHALL follow the prototype's BrowseFollows (events-page-redesign) without Curated: "Back" to All Events, the title "Calendars", under it a line, then "Your calendars", "Focus areas" and "Cities". The line SHALL be "Subscribe to a calendar to get notified about its new events and changes to existing ones. Find one below, or create your own." while calendars notify, else "Subscribe to a calendar to keep it in Your calendars and open it any time. You won't get emails about new events." (unknown: see "Calendar notifications switch"). The page SHALL have the prototype's soft blue wash at the top, whatever the switch. Signed out, the page SHALL show the same line and sections, and Subscribe and "Create a calendar" SHALL open the sign-in prompt.

#### Scenario: Signed out

- **GIVEN** a signed-out visitor
- **WHEN** they press "Subscribe" on Neurotech
- **THEN** the sign-in prompt opens and nothing is followed

### Requirement: Your calendars on the Calendars page

"Your calendars" SHALL always show, with a count badge of every created and followed item and "Create a calendar", which opens the calendar modal empty. It SHALL list the member's created calendars (with "Private", "Members" or "Anyone with the link", a lock for Private, the upcoming count and, unless calendars do not notify, Subscribe / Subscribed), then followed shared calendars, focus areas and cities, each with "Subscribed". With none it SHALL show, whatever the switch, a calendar icon, a title and a text, of which only the words follow the switch: "No calendars yet" and "Subscribe to a calendar to get notified when it adds an event or an event in it changes. Find one below by focus area or city, or create your own from any mix of focus areas, cities and hosts." while calendars notify, else "Nothing here yet" and "Subscribe to a focus area or a city below, or create your own from any mix of focus areas, cities and hosts." The block SHALL be low, so that the sections under it show on a laptop: the text takes the width of the block, two lines on desktop (LAB-3807).

#### Scenario: Nothing yet

- **GIVEN** a member with no created or followed calendars
- **WHEN** they open the Calendars page
- **THEN** "Your calendars" shows the empty text and "Create a calendar"

### Requirement: Focus areas on the Calendars page

"Focus areas" SHALL show the four focus areas as cover cards, two rows of two at every width (the prototype; LAB-3683): the area's cover, name, description, "N upcoming · next <Mon D>" (or "Nothing upcoming yet") and Subscribe / Subscribed. A press on the card SHALL open the focus area's page. Counts and dates SHALL be All Events' own filter over the same live and upcoming events.

#### Scenario: A focus area's count

- **WHEN** the Calendars page shows AI & Robotics
- **THEN** its count equals what `/events/all?focus=FA3` lists

### Requirement: Cities on the Calendars page

"Cities" SHALL list every city with live or upcoming in-person events, busiest first, then the soonest, then by name, each with its tile, count and Subscribe / Subscribed. The member's profile city SHALL lead, its meta starting "Near you · ". A press SHALL open `/events/all?city=<city>`.

#### Scenario: Near you first

- **GIVEN** a member whose profile city is Paris
- **WHEN** they open the Calendars page
- **THEN** Paris is the first city, marked "Near you · "

### Requirement: A calendar's page

A focus area's page and a custom calendar's page SHALL follow the prototype's calendar page: the site's nav, "All events", a header card (cover, kicker, title, description, the filter summary for a custom calendar, "N live & upcoming · next <Mon D>", actions), then "Live & upcoming | Past" with counts and All Events' List of the events the calendar matches. An event SHALL open the event drawer. There SHALL be no filter rail, pill rows, side cards or contributors.

From 1200px a calendar's page SHALL have All Events' side month calendar beside the List, sticky, marking only the days of the calendar's events on the tab shown; a day with events SHALL scroll the List to it.

#### Scenario: Past

- **WHEN** a visitor presses "Past" on Neurotech's page
- **THEN** the list shows Neurotech's past events and the address gains `when=past`

### Requirement: An empty calendar

When a calendar's page has no events on a tab, it SHALL say "No upcoming events in this calendar yet." on Live & upcoming or "No past events in this calendar." on Past, with a "See all events" text link to `/events/all`, and SHALL NOT show All Events' "Try another search or filter" text.

#### Scenario: Nothing past

- **GIVEN** a calendar with no past events
- **WHEN** a visitor presses "Past"
- **THEN** the page says "No past events in this calendar." with "See all events"

### Requirement: Calendar page kickers and actions

The kicker SHALL be "Focus area"; "Your calendar · <Private|Members|Anyone with the link>" for the owner, with a lock for Private; or "Shared calendar", plus " · by <owner>" when the API names one. A focus area and another member's shared calendar SHALL have Subscribe, and under the meta line "Subscribers get notified when this calendar adds an event or an event in it changes." while calendars notify, else "Subscribing keeps this calendar in Your calendars. You won't get emails about new events." (unknown: see "Calendar notifications switch"), signed out and once subscribed too. The owner's page SHALL have the line only while calendars notify, and Subscribe as "The owner's Subscribe" says. The owner SHALL have Edit (the calendar modal) and Delete, which asks "Delete <name>?" first, then toasts "Deleted <name>." and opens the Calendars page.

#### Scenario: What Subscribe does

- **GIVEN** calendars do not notify
- **WHEN** a signed-out visitor opens Neurotech's page
- **THEN** the header card says "Subscribing keeps this calendar in Your calendars. You won't get emails about new events."

#### Scenario: The owner deletes

- **WHEN** the owner confirms Delete
- **THEN** the calendar is deleted, the toast shows and the Calendars page opens

### Requirement: Calendar page visibility

The server SHALL read a custom calendar with the viewer's own token and never from a cache shared across viewers. A calendar the API does not show the viewer (404) SHALL be not found. A Members calendar for a signed-out visitor (401) SHALL show only "Sign in to see this calendar." and "Sign in", with nothing of the calendar.

#### Scenario: Private, not the owner

- **GIVEN** a Private calendar
- **WHEN** another member opens its address
- **THEN** the page is not found

### Requirement: Calendar addresses that are not calendars

An address under `/events/calendars/` that is not a calendar uid (22 base64url characters), such as `/events/calendars/mine`, SHALL be not found for everyone, without asking the calendars API.

#### Scenario: The API's own list

- **GIVEN** a signed-in member
- **WHEN** they open `/events/calendars/mine`
- **THEN** the page is not found

### Requirement: Calendar page metadata

A custom calendar's title, description and share cards SHALL name and describe it only when it is open to anyone with the link, for every viewer; a Private or Members calendar SHALL be "Calendar | Events | Protocol Labs Directory". Custom calendar pages SHALL be noindex. A focus area's page SHALL be "<area> | Events | Protocol Labs Directory" with its description, indexed like All Events. The Calendars page's description SHALL be "Subscribe to Protocol Labs network events by focus area or city, or make your own calendar."

#### Scenario: The owner shares a Members calendar

- **WHEN** a link preview of the owner's Members calendar is made
- **THEN** it does not carry the calendar's name or description

### Requirement: Share a calendar

A calendar's page SHALL have All Events' Share menu at every width, saying "Opens the <title> page." "Copy link" SHALL copy the page's address. "Embed on a website" SHALL open the Embed dialog for the List with the calendar's focus areas, cities, hosts and topics, as All Events' embed writes them, and Past when that tab is on. There Share SHALL have the size and look of Edit and Delete (the bordered neutral button, size s); All Events' own Share keeps its look (LAB-3680).

A Private calendar's page SHALL have no Share, since only its owner can open it (LAB-3679). When the owner changes its visibility, Share SHALL show or go without a reload.

The Embed dialog's subtitle SHALL be "<title> · Live & upcoming events", or "<title> · Past events" on Past (the prototype's).

The embed's title and that subtitle SHALL name the calendar only when its metadata may (a focus area, or a calendar open to anyone with the link); for a Private or Members calendar they SHALL put its filters, as All Events' embed lists them, in place of the title.

#### Scenario: A Private calendar

- **GIVEN** an owner on their Private calendar's page
- **THEN** it has no Share
- **WHEN** they make it Members in the calendar modal
- **THEN** Share shows, with no reload

#### Scenario: Embed a custom calendar

- **GIVEN** a calendar of AI & Robotics in Lisbon hosted by PL Venture
- **WHEN** its owner opens "Embed on a website"
- **THEN** the code's link is `/events/embed?focus=FA3&city=Lisbon&host=PL+Venture`

### Requirement: Calendar pages analytics

The pages SHALL record `events-calendars-page-viewed` (`signed_in`), `events-calendar-viewed` (`type`: `focus` or `custom`; `signed_in`; `visibility`; `is_owner`), `events-calendar-link-copied` (`type`) and `events-calendar-embed-opened` (`type` and the four filter counts). `events-calendar-followed` and `events-calendar-unfollowed` SHALL carry `source`: `card` ("Your calendars" on All Events), `calendars-page` or `calendar-page`; `all-events`, the headers' Subscribe, is no longer sent (LAB-3808). No event SHALL carry a name or a filter value.

#### Scenario: Follow from the Calendars page

- **WHEN** a member follows Neurotech on the Calendars page
- **THEN** `events-calendar-followed` is recorded with `type` = `FOCUS_AREA` and `source` = `calendars-page`
