## MODIFIED Requirements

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

The Calendars pages and All Events SHALL read `GET /v1/irl/calendar-notifications` (`{ "inApp": boolean, "email": boolean }`) on the server, for every request, with no token (LAB-3705, LAB-3751). Any failure, an answer slower than one second or a body without both booleans SHALL count as both off. "Calendars notify" below means `inApp` is true; "calendars email" means `inApp` and `email` are both true. `email` alone SHALL change nothing. There SHALL be no build flag for it.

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

- **GIVEN** the switch's request fails or takes more than a second
- **WHEN** a member opens the Calendars page
- **THEN** the page opens with a plus on Subscribe, no intro and no text that promises a notice
