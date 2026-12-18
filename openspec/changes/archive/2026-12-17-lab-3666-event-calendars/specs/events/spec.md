## MODIFIED Requirements

### Requirement: A chosen city has a header

A city is picked with a location pill, in the City filter or with "All <city> events" (LAB-3540 removed the Browse by city tiles; LAB-3576 added the pills). In List, a picked city SHALL have a header above the list (LAB-3540 section 5): the city's generated art with its three-letter code, "← All cities", the city's name, its event count ("3 live & upcoming events", LAB-3425), its date range and, when every event in the list shares one UTC offset, "Times in <city> time (UTC+1)" (none when the offsets differ; LAB-3418 design decision P13). Every view SHALL show only that city's events. Calendar and Map SHALL show no city header (LAB-3375): a picked city SHALL show there as its location pill, on (LAB-3576; no longer a chip). The word "Gatherings" SHALL NOT appear on the page. With event calendars on (LAB-3666, see "A view of focus areas and cities has a header"), the city header SHALL show only while the city is the one focus area or city picked, and SHALL have Follow beside the city's name.

#### Scenario: Choosing a city

- **GIVEN** upcoming events in 7 cities
- **WHEN** a visitor picks Dubai in the City filter
- **THEN** the page shows the Dubai header and only Dubai events
- **AND** with one event there, the header's count reads "1 live & upcoming event"

#### Scenario: Leaving the city

- **GIVEN** the page is scoped to Dubai
- **WHEN** the visitor presses "← All cities"
- **THEN** every city's events show again, the City filter is cleared and "All locations" is on

#### Scenario: Following the city from its header

- **GIVEN** a build with `NEXT_PUBLIC_SHOW_EVENT_CALENDARS=true` and a signed-in member
- **WHEN** they pick Berlin alone and press "Follow" beside its name
- **THEN** the button reads "Following" and a toast says "You're following Berlin."

### Requirement: The List view

The List view SHALL be the default. On Live & upcoming it SHALL group events by start day, soonest first. Each day SHALL have a date label (for example "Dec 3 / Thursday"), at the size of a card's time line, that stays in view while its events scroll. From 1200px the side column SHALL be 320px wide, 24px from the cards, which SHALL take the rest (LAB-3576); below 1200px there is no side calendar and the cards SHALL fill the width (LAB-3425). The side calendar SHALL show one month, Monday first, with "‹ ›" to step months, today marked, and each day of the list as a button. A press on a day SHALL scroll the list to it. The day at the top of the list SHALL be marked as current, and the month SHALL follow the list as it scrolls. Under the month it SHALL say "N days with events this month". It SHALL stay in view under the sticky head, scrolling on its own when its cards are taller than the screen, with the side column's cards under it, in this order: "You're going" (or "You went"), "Your calendars" (with event calendars on, LAB-3666), Near you, "Who hosts" (LAB-3576), and SHALL NOT show in the embed. Below 1200px "You're going", "Your calendars" and Near you SHALL sit above the list instead, and "Who hosts" SHALL NOT show; a link with `?event=<uid>` SHALL still scroll to the event's card in the list, not to its row in those cards. The loading state SHALL have the same width, and its dates SHALL be as tall as the list's, on phones too. Each card SHALL show: the start time in the event's time zone with its UTC offset, and "Day n of m" for a multi-day event, where n SHALL always be from 1 to m, also when the viewer's day is already past the event's last day; the title; its focus area tags; the host when known; the place ("Online" for an online event, the city with "also online" for a hybrid one); the going count with up to 3 faces when the event shows attendance; and the picture, or the generated cover. Its photos (the picture, the hosts' and the faces) SHALL load only near the screen, in room kept for them, as they SHALL on Week cards and the map's lists (LAB-3418). On phones the date SHALL sit above its cards.

#### Scenario: Multi-day event

- **GIVEN** an event on Dec 3–4 starting 9:00 in Asia/Kolkata
- **WHEN** the visitor opens the List view
- **THEN** its card under Dec 3 reads "9:00 AM UTC+5:30 · Day 1 of 2"

#### Scenario: The viewer's day is past the last day

- **GIVEN** an event on Dec 3–4 in New York that is still on there, and a viewer in Tokyo, where it is already Dec 5
- **WHEN** the visitor opens the List view
- **THEN** its card reads "Day 2 of 2", never "Day 3 of 2"

#### Scenario: The list beside the side calendar

- **GIVEN** a 1440px screen
- **WHEN** the visitor opens the List view and presses Dec 10 in the side calendar
- **THEN** the list scrolls to Dec 10 and the calendar marks it
- **AND** on a 1024px screen there is no side calendar and the cards fill the width

#### Scenario: Online event

- **GIVEN** an online event
- **THEN** its card's place reads "Online"

### Requirement: All Events analytics

The page SHALL record these PostHog events:

- `event-drawer-opened` with `source` = `all-events` when the drawer opens from the page, and `embed` when it opens inside `/events/embed` (LAB-3392);
- `events-view-changed` with `view` (`list`, `calendar` or `map`) and, for the calendar, `mode` (`week` or `month`). In this and every other All Events event, `calendar` is the Schedule view: the value stays after its rename (LAB-3665), so the PostHog series stay one;
- `events-when-changed` with `when` (`upcoming` or `past`) and `view`, when the visitor switches tabs (LAB-3418);
- `events-year-changed` with `year` (`2025` or `all`) and `view`, when the visitor picks a year or "All years" on Past (LAB-3418), presses "Show all N past events" (`all`) or "Show all events" in Past's empty state (`all`, unless the year was already `all`). Picking "Most recent" (LAB-3540) SHALL record nothing: it has no approved value;
- `events-filters-applied` with the filter `key` (any of the page's filters: `search`, `focus`, `host`, `city`, `topic`, `mode`, `access`, `going` or `featured`) and its `values`, for every filter change whichever control made it (the rail, a chip, a focus area or location pill, a Who hosts row, "Clear all"), once that filter has been still for 300ms; "Clear all" records each filter it empties, with no values;
- `events-city-selected` with `city` and `from` (`tile`, `filter`, `near-you` or `pill`), in addition, whenever a single city is chosen; `pill` when a location pill makes it the only city (LAB-3576).
- `events-past-unfolded` with `count` (the past events it shows), when the bar above the List unfolds the recent past on Live & upcoming (LAB-3576); folding records nothing;
- `events-side-card-clicked` with `card` (`going`, `hosts` or `calendars`) and `action` (`event`, `profile`, `host` or `contributors`; for `calendars`: `browse`, `create`, `calendar`, `focus-area` or `city`), when a row or link of "You're going" / "You went", "Who hosts" or "Your calendars" (LAB-3666) is pressed (LAB-3576); a host row also records the Host filter change as `events-filters-applied` with `key` = `host`;
- `events-location-dialog-opened` with `from` (`add`, `change` or `no-events`), when a Near you row opens the "Your location" dialog, and `events-location-saved` with the same `from` when a location is saved there (LAB-3394);
- `events-embed-link-copied` with `view`, `filters_count` (the applied values the link carries) and `details` (`embed`, or `labos` when ticked, LAB-3392), when Copy link in the Embed dialog copies the link (LAB-3352, LAB-3365);
- `events-embed-code-copied` with `view`, `filters_count` and `details`, when Copy code copies the iframe code (LAB-3365);
- `events-embed-viewed` with the `view` it opened on, `referrer_host` (the framing site's host, or null) and `details` (`embed` or `labos`), once per load of `/events/embed`, but not for the Embed dialog's preview, where LabOS frames itself (LAB-3365).

The toolbar Share menu's "Copy link" SHALL record nothing.

No filter event SHALL be recorded for filters read from the address on landing, and a later change to another param (the view, the open event) SHALL NOT cancel a pending filter event.

#### Scenario: Opening an event from the list

- **WHEN** a visitor opens event A from the List view
- **THEN** `event-drawer-opened` is recorded with `event_uid` = A's uid and `source` = `all-events`

## ADDED Requirements

### Requirement: A view of focus areas and cities has a header

With event calendars on (LAB-3666), the List SHALL show a header above the list whenever focus areas or cities are picked, except one city alone (it keeps the city header). Its back button ("← All focus areas", "← All cities", or "← All events" for both) SHALL clear focus areas and cities and keep the other filters. Its title SHALL be the first focus area, "+N" for the others, then "in" and the cities alike, "+N" showing the rest in a tooltip. With the flag off, no such header SHALL show.

#### Scenario: A combination

- **GIVEN** `/events/all?focus=FA3|FA1&city=Lisbon|Berlin` with calendars on
- **WHEN** the page loads
- **THEN** the title reads "AI & Robotics +1 in Lisbon +1", with "Save as calendar" and no "Follow"

### Requirement: One focus area's header

The view header for one focus area SHALL also show the area's cover, what it covers, and "Open <area>'s page" (to `/events/calendars/focus-areas/<slug>`). Every view header's meta line SHALL be as on the city header: the count and the date span.

#### Scenario: One focus area

- **GIVEN** `/events/all?focus=FA3` with calendars on
- **WHEN** the page loads
- **THEN** the header reads "AI & Robotics" with "Follow", its description, "2 live & upcoming events" and "Open AI & Robotics's page"

### Requirement: Follow and Save as calendar on the headers

With event calendars on, a header for one focus area or one city SHALL have "Follow". A header for two or more SHALL have "Save as calendar", or "Saved as <name>", a link to the calendar's page, when a calendar the member made has the same focus areas and cities (order and case ignored) and no hosts or topics. Signed out, "Follow" and "Save as calendar" SHALL open the sign-in prompt. The behaviour of Follow and of the calendar modal is in the event-calendars spec.

#### Scenario: Already saved

- **GIVEN** the member made a calendar of Digital Human Rights and AI & Robotics, nothing else
- **WHEN** they open `/events/all?focus=FA1|FA3`
- **THEN** the header shows "Saved as <name>", linking to `/events/calendars/<uid>`

### Requirement: Your calendars on the page

With event calendars on, the List SHALL show a "Your calendars" card on both tabs, after "You're going", in the side column from 1200px and above the list below. It SHALL NOT show in the embed. It SHALL list the calendars the member made (newest first, a lock on a Private one), then the focus areas, the cities and other members' calendars they follow, each with its number of live and upcoming events ("1 event", "3 events"), counted as All Events counts them.

#### Scenario: Rows in order

- **GIVEN** a member who made a Private calendar and follows Neurotech and Berlin
- **WHEN** they open `/events/all`
- **THEN** "Your calendars" lists the calendar with a lock, then Neurotech, then Berlin, each with its count

### Requirement: Your calendars rows and links

In "Your calendars", a calendar or focus area row SHALL open its page; a city row SHALL set the City filter to that city alone, marked while it is the only city picked. "Browse" SHALL lead to `/events/calendars`, and "Create a calendar" SHALL open the calendar modal. With nothing made or followed, signed out, or when the list fails to load, the card SHALL say "Follow a focus area or a city, or create your own calendar."; signed out, "Create a calendar" SHALL open the sign-in prompt.

#### Scenario: Signed out

- **WHEN** a visitor opens `/events/all` signed out
- **THEN** "Your calendars" shows the empty line, "Browse" and "Create a calendar", and "Create a calendar" opens the sign-in prompt
- **AND** the page does not call the calendars API

### Requirement: Save as calendar beside the chips

With event calendars on, the applied filter chips (shown for a host, topic or any filter but focus area and city) SHALL end with "Save as calendar" after "Clear all" when a focus area, city, host or topic is applied. It SHALL open the calendar modal with those four filters picked (signed out: the sign-in prompt). It SHALL NOT show for filters a calendar cannot keep (search, mode, access, going, featured) alone. Focus areas and cities alone show no chips: their view header has "Save as calendar".

#### Scenario: Saving a host's events

- **GIVEN** `/events/all?host=PL%20Venture`
- **WHEN** the member presses "Save as calendar" beside "Clear all"
- **THEN** the calendar modal opens with PL Venture on
