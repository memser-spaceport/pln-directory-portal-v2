## MODIFIED Requirements

### Requirement: Calendar notifications switch

The Calendars pages and All Events SHALL read `GET /v1/irl/calendar-notifications` (`{ "inApp": boolean, "email": boolean }`) on the server, for every request, with no token (LAB-3705, LAB-3751). Any failure, an answer slower than one second or a body without both booleans SHALL count as both off. "Calendars notify" below means `inApp` is true; `email` SHALL change no text. There SHALL be no build flag for it.

Every text that says what a calendar gives, the bell and the intro SHALL follow that one answer together: the Calendars page's line and empty state, the calendar modal, a calendar page's note, the "You're subscribed" toast and the empty line of "Your calendars" on All Events (LAB-3751, see the events spec).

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

As it opens and at each step, the picture's front sheet SHALL fade in while it rises 10px (320ms) and the title and text while they rise 4px (240ms), with the prototype's easing; nothing else on the card SHALL move. With reduced motion on, both SHALL be in place at once.

#### Scenario: Closed once

- **GIVEN** a member who pressed "Got it" or "Close introduction"
- **WHEN** they open the Calendars page again in the same browser
- **THEN** the page shows its line and no intro

#### Scenario: The next step with reduced motion

- **GIVEN** a member whose system asks for reduced motion
- **WHEN** they press "Next" in the intro
- **THEN** the next step's picture and text are there at once and nothing moves
