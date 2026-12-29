## MODIFIED Requirements

### Requirement: Calendar notifications switch

The Calendars pages and All Events SHALL read `GET /v1/irl/calendar-notifications` (`{ "inApp": boolean, "email": boolean }`) on the server, for every request, with no token (LAB-3705, LAB-3751). Any failure, an answer slower than one second or a body without both booleans SHALL count as both off. "Calendars notify" below means `inApp` is true; `email` SHALL change no text. There SHALL be no build flag for it.

Every text that says what a calendar gives, the bell and the intro SHALL follow that one answer together: the Calendars page's line and empty state, the calendar modal, a calendar page's note, the "You're subscribed" toast and the empty line of "Your calendars" on All Events (LAB-3751, see the events spec). One exception: the edit modal of a calendar whose owner turned its notices off (see "Edit and delete a calendar").

The answer changes words, the bell and the intro, not the look: the Calendars page's blue wash and its empty-state block (icon, title, text) SHALL show whatever the switch.

#### Scenario: Switched on

- **GIVEN** the API answers `{ "inApp": true, "email": false }`
- **WHEN** a member opens the Calendars page
- **THEN** Subscribe has a bell, the texts say they get notified, and none mentions email

#### Scenario: The API is down

- **GIVEN** the switch's request fails or takes more than a second
- **WHEN** a member opens the Calendars page
- **THEN** the page opens with a plus on Subscribe, no intro and no text that promises a notice

### Requirement: Your calendars on the Calendars page

"Your calendars" SHALL always show, with a count badge of every created and followed item and "Create a calendar", which opens the calendar modal empty. It SHALL list the member's created calendars (with "Private", "Members" or "Anyone with the link", a lock for Private, the upcoming count and, while calendars notify, Subscribe / Subscribed), then followed shared calendars, focus areas and cities, each with "Subscribed". With none it SHALL show, whatever the switch, a calendar icon, a title and a text, of which only the words follow the switch: "No calendars yet" and "Subscribe to a calendar to get notified when it adds an event or an event in it changes. Find one below by focus area or city, or create your own from any mix of focus areas, cities and hosts." while calendars notify, else "Nothing here yet" and "Subscribe to a focus area or a city below, or create your own from any mix of focus areas, cities and hosts."

#### Scenario: Nothing yet

- **GIVEN** a member with no created or followed calendars
- **WHEN** they open the Calendars page
- **THEN** "Your calendars" shows the empty text and "Create a calendar"

### Requirement: Edit and delete a calendar

The owner SHALL be able to edit a calendar in the same modal, search included, titled "Edit calendar", with the same text under the title (but while calendars notify and the owner has turned the calendar's notices off, as their list says now, only "Pick what it shows.") and "Save changes", which SHALL stay disabled until something changed and SHALL send only what changed (an emptied description is cleared). Saved, it SHALL toast "Saved <name>.". The edit modal SHALL have "Delete calendar", which SHALL ask "Delete <name>?" / "People who subscribe to it lose it from their calendars." with Cancel and Delete; Escape SHALL close that question only. Deleted, the calendar SHALL leave "Your calendars", and a toast SHALL say "Deleted <name>.".

#### Scenario: Delete asks first

- **WHEN** the owner presses "Delete calendar"
- **THEN** "Delete <name>?" shows, and Cancel keeps the calendar and the modal
