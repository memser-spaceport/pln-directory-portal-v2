# Event calendars

## ADDED Requirements

### Requirement: Calendar notifications switch

The Calendars pages and All Events SHALL read `GET /v1/irl/calendar-notifications` (`{ "inApp": boolean, "email": boolean }`) on the server, for every request, with no token (LAB-3705, LAB-3751). Any failure, an answer slower than one second or a body without both booleans SHALL count as both off. "Calendars notify" below means `inApp` is true; `email` SHALL change no text. There SHALL be no build flag for it.

Every text that says what a calendar gives, the bell and the intro SHALL follow that one answer together: the Calendars page's line and empty state, the calendar modal, a calendar page's note and the "You're subscribed" toast. "Your calendars" on All Events keeps its text.

#### Scenario: Switched on

- **GIVEN** the API answers `{ "inApp": true, "email": false }`
- **WHEN** a member opens the Calendars page
- **THEN** Subscribe has a bell, the texts say they get notified, and none mentions email

#### Scenario: The API is down

- **GIVEN** the switch's request fails or takes more than a second
- **WHEN** a member opens the Calendars page
- **THEN** the page opens with a plus on Subscribe, no intro and no text that promises a notice

### Requirement: Calendars intro

While calendars notify, the Calendars page SHALL show an intro card under its title, in place of the line, until it is closed once in this browser (LAB-3705; kept in localStorage, which signing in clears). It SHALL follow the prototype's CalendarsIntro: a picture, a title, a text, a dash per step that opens it, "Next", then "Got it" on the last step; "Got it" and "Close introduction" close it. The server's HTML SHALL have the line and not the intro.

Its steps SHALL be "Welcome to Calendars", "Subscribe to get notified", "Find them next to the events" and "Make your own". Closed, the focus SHALL go to the page's title.

#### Scenario: Closed once

- **GIVEN** a member who pressed "Got it" or "Close introduction"
- **WHEN** they open the Calendars page again in the same browser
- **THEN** the page shows its line and no intro

## MODIFIED Requirements

### Requirement: Follow

A signed-in member SHALL be able to follow a focus area, a city or another member's shared calendar with "Subscribe" (a bell while calendars notify, else a plus), which reads "Subscribed" (a grey tick) while they follow it; a second press unfollows. Every visible text about calendars SHALL say subscribe, never follow (LAB-3705); the API, the code and the analytics keep "follow", and so does Follow outside calendars (teams, members, gatherings, news). The button's accessible name SHALL be "Subscribe to <name>" or "Subscribed to <name>". The change SHALL show at once and SHALL be undone, with the toast "Could not update your calendars. Try again.", when the API refuses it. A follow SHALL toast "You're subscribed to <name>.", and while calendars notify also "You'll get notified about new events and changes." A city SHALL count as followed whatever its case, and "Your calendars" SHALL show the spelling the API stored. Signed out, "Subscribe" SHALL open the sign-in prompt.

No text SHALL promise an email, and one SHALL promise a notice only while calendars notify (see "Calendar notifications switch"). What a member gets SHALL be said before they act (LAB-3714, LAB-3705): on the Calendars page, in the calendar modal, and in the header card of a calendar's page that has Subscribe. All Events' focus area and city headers SHALL NOT carry the line, since it would push the event list down. "Your calendars" lists calendars, not their events, so no text SHALL say the events show there.

While a calendar write (create, edit, delete, follow, unfollow) is in flight, the member's calendars and follows SHALL NOT be reloaded, so a button never shows the state from before the press; they SHALL be reloaded once the write settles.

#### Scenario: Follow on the Calendars page holds

- **GIVEN** the member's calendars were loaded a while ago
- **WHEN** they press "Subscribe" on AI & Robotics and it joins "Your calendars" before the API answers
- **THEN** the button reads "Subscribed" throughout, never "Subscribe" again

#### Scenario: A failed follow

- **GIVEN** the API is down
- **WHEN** a member presses "Subscribe" on Neurotech
- **THEN** the button reads "Subscribed", then "Subscribe" again, with the error toast

### Requirement: Create a calendar

The calendar modal SHALL follow the prototype's CreateCalendarModal (events-page-redesign): "Create a calendar", then "Pick what it shows. You’ll get notified about its new events and changes." while calendars notify, else "Pick what it shows." and under it "Saves these filters as a calendar in Your calendars. Open it to see matching events. You won't get emails about new ones.", a required name, an optional description, focus area, city and host pills (every city with a live or upcoming event and the six busiest hosts, then "All N hosts"), a search above the city and the host pills (see "Search any city or host"), topic pills only when it opens with topics, and "Who can see it": Private (the default), Members, Anyone with the link. The footer SHALL say "N upcoming events match" (counted as above), "No upcoming events match yet" when the filters match none, or "Pick at least one filter". "Create calendar" SHALL stay disabled until there is a name and a filter; a calendar that matches no upcoming event SHALL be saved like any other.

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

### Requirement: Edit and delete a calendar

The owner SHALL be able to edit a calendar in the same modal, search included, titled "Edit calendar", with the same text under the title and "Save changes", which SHALL stay disabled until something changed and SHALL send only what changed (an emptied description is cleared). Saved, it SHALL toast "Saved <name>.". The edit modal SHALL have "Delete calendar", which SHALL ask "Delete <name>?" / "People who subscribe to it lose it from their calendars." with Cancel and Delete; Escape SHALL close that question only. Deleted, the calendar SHALL leave "Your calendars", and a toast SHALL say "Deleted <name>.".

#### Scenario: Delete asks first

- **WHEN** the owner presses "Delete calendar"
- **THEN** "Delete <name>?" shows, and Cancel keeps the calendar and the modal

### Requirement: The Calendars page

`/events/calendars` SHALL follow the prototype's BrowseFollows (events-page-redesign) without Curated: "Back" to All Events, the title "Calendars", under it a line, then "Your calendars", "Focus areas" and "Cities". The line SHALL be "Subscribe to a calendar to get notified about its new events and changes to existing ones. Find one below, or create your own." while calendars notify, else "Subscribe to a calendar to keep it in Your calendars and open it any time. You won't get emails about new events." The page SHALL have the prototype's soft blue wash at the top, whatever the switch. Signed out, the page SHALL show the same line and sections, and Subscribe and "Create a calendar" SHALL open the sign-in prompt.

#### Scenario: Signed out

- **GIVEN** a signed-out visitor
- **WHEN** they press "Subscribe" on Neurotech
- **THEN** the sign-in prompt opens and nothing is followed

### Requirement: Your calendars on the Calendars page

"Your calendars" SHALL always show, with a count badge of every created and followed item and "Create a calendar", which opens the calendar modal empty. It SHALL list the member's created calendars (with "Private", "Members" or "Anyone with the link", a lock for Private, and the upcoming count), then followed shared calendars, focus areas and cities, each with "Subscribed". With none it SHALL show a calendar icon, a title and a text: "No calendars yet" and "Subscribe to a calendar to get notified when it adds an event or an event in it changes. Find one below by focus area or city, or create your own from any mix of focus areas, cities and hosts." while calendars notify, else "Nothing here yet." and "Subscribe to a focus area or a city below, or create your own from any mix of focus areas, cities and hosts."

#### Scenario: Nothing yet

- **GIVEN** a member with no created or followed calendars
- **WHEN** they open the Calendars page
- **THEN** "Your calendars" shows the empty text and "Create a calendar"

### Requirement: Calendar page kickers and actions

The kicker SHALL be "Focus area"; "Your calendar · <Private|Members|Anyone with the link>" for the owner, with a lock for Private; or "Shared calendar", plus " · by <owner>" when the API names one. A focus area and another member's shared calendar SHALL have Subscribe, and under the meta line "Subscribers get notified when this calendar adds an event or an event in it changes." while calendars notify, else "Subscribing keeps this calendar in Your calendars. You won't get emails about new events.", signed out and once subscribed too. The owner's page SHALL have neither. The owner SHALL have Edit (the calendar modal) and Delete, which asks "Delete <name>?" first, then toasts "Deleted <name>." and opens the Calendars page.

#### Scenario: What Subscribe does

- **GIVEN** calendars do not notify
- **WHEN** a signed-out visitor opens Neurotech's page
- **THEN** the header card says "Subscribing keeps this calendar in Your calendars. You won't get emails about new events."

#### Scenario: The owner deletes

- **WHEN** the owner confirms Delete
- **THEN** the calendar is deleted, the toast shows and the Calendars page opens
