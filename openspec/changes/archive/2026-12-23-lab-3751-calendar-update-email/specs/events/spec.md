## MODIFIED Requirements

### Requirement: Your calendars rows and links

In "Your calendars", a calendar or focus area row SHALL open its page; a city row SHALL set the City filter to that city alone, marked while it is the only city picked. "Browse" SHALL lead to `/events/calendars`, and "Create a calendar" SHALL open the calendar modal. With nothing made or subscribed to, or signed out, the card SHALL say "No calendars yet. Subscribe to one to get notified about its new events and changes." while calendars notify, "No calendars yet. Subscribe to one to get notified about its new events and changes, and a weekly email." while calendars email (LAB-3751, "Calendar notifications switch" in the event-calendars spec), else "Subscribe to a focus area or a city, or create your own calendar."; when the list fails to load it SHALL say the latter, whatever the switch. Signed out, "Create a calendar" SHALL open the sign-in prompt.

#### Scenario: Signed out

- **WHEN** a visitor opens `/events/all` signed out
- **THEN** "Your calendars" shows the empty line, "Browse" and "Create a calendar", and "Create a calendar" opens the sign-in prompt
- **AND** the page does not call the calendars API
