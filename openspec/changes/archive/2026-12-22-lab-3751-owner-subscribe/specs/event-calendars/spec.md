## ADDED Requirements

### Requirement: The owner's Subscribe

While calendars notify, the owner SHALL have Subscribe / Subscribed on their own calendar (LAB-3751): on its page, before Edit, and in "Your calendars" on the Calendars page. It SHALL say whether they get notices about it, which they do until they turn it off. A press SHALL change only the button: no "You're subscribed" toast and no motion, and the calendar SHALL stay in "Your calendars" once. A refused press SHALL be undone as any follow is.

While calendars do not notify the owner SHALL have no Subscribe.

#### Scenario: Turned off and on again

- **GIVEN** calendars notify and a member has the calendar "Lisbon AI"
- **WHEN** they press "Subscribed" on it, then "Subscribe"
- **THEN** the button reads "Subscribe", then "Subscribed", no toast shows, and "Your calendars" lists "Lisbon AI" once
- **AND** `events-calendar-unfollowed`, then `events-calendar-followed`, are recorded with `is_owner` = true

#### Scenario: Calendars do not notify

- **GIVEN** the switch is off
- **WHEN** the owner opens their calendar
- **THEN** it has Edit, Delete and Share, no Subscribe and no line about it

### Requirement: Notices about calendar events

A notice about an event in a member's calendars SHALL show among the updates as "Events", with the API's title, text and link (LAB-3751). `/events/all?event=<uid>` SHALL open that event and `/events/calendars` the Calendars page. A notice that links to an event SHALL be read once it is pressed or its event is open on All Events; All Events alone, or with another event open, SHALL leave it unread.

#### Scenario: All Events is open

- **GIVEN** unread notices about two events
- **WHEN** the member opens All Events, then one of the two events
- **THEN** both stay unread, then only that event's notice is read

## MODIFIED Requirements

### Requirement: Your calendars on the Calendars page

"Your calendars" SHALL always show, with a count badge of every created and followed item and "Create a calendar", which opens the calendar modal empty. It SHALL list the member's created calendars (with "Private", "Members" or "Anyone with the link", a lock for Private, the upcoming count and, while calendars notify, Subscribe / Subscribed), then followed shared calendars, focus areas and cities, each with "Subscribed". With none it SHALL show a calendar icon, a title and a text: "No calendars yet" and "Subscribe to a calendar to get notified when it adds an event or an event in it changes. Find one below by focus area or city, or create your own from any mix of focus areas, cities and hosts." while calendars notify, else "Nothing here yet." and "Subscribe to a focus area or a city below, or create your own from any mix of focus areas, cities and hosts."

#### Scenario: Nothing yet

- **GIVEN** a member with no created or followed calendars
- **WHEN** they open the Calendars page
- **THEN** "Your calendars" shows the empty text and "Create a calendar"

### Requirement: Calendar page kickers and actions

The kicker SHALL be "Focus area"; "Your calendar · <Private|Members|Anyone with the link>" for the owner, with a lock for Private; or "Shared calendar", plus " · by <owner>" when the API names one. A focus area and another member's shared calendar SHALL have Subscribe, and under the meta line "Subscribers get notified when this calendar adds an event or an event in it changes." while calendars notify, else "Subscribing keeps this calendar in Your calendars. You won't get emails about new events.", signed out and once subscribed too. The owner's page SHALL have both only while calendars notify (see "The owner's Subscribe"). The owner SHALL have Edit (the calendar modal) and Delete, which asks "Delete <name>?" first, then toasts "Deleted <name>." and opens the Calendars page.

#### Scenario: What Subscribe does

- **GIVEN** calendars do not notify
- **WHEN** a signed-out visitor opens Neurotech's page
- **THEN** the header card says "Subscribing keeps this calendar in Your calendars. You won't get emails about new events."

#### Scenario: The owner deletes

- **WHEN** the owner confirms Delete
- **THEN** the calendar is deleted, the toast shows and the Calendars page opens
