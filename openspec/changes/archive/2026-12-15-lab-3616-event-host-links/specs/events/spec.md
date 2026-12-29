# Spec Delta

## ADDED Requirements

### Requirement: Matched hosts link to their profile

In the drawer's "Hosted by", a host or co-host that the events API matches to one member or one team SHALL show a 20px picture before its name: a team's logo as a rounded square, a member's photo as a circle (LAB-3639, Polina's prototype). With no picture on file it SHALL show the generated mark for its name. Its name and picture SHALL be one link to that member's or team's LabOS profile, opening in a new tab.

#### Scenario: A team host and a member co-host

- **GIVEN** an event hosted by "Protocol Labs", which matches one team, and co-hosted by "Jane Doe", which matches one member
- **WHEN** a visitor opens it in the drawer
- **THEN** "Hosted by" shows the team's logo as a rounded square and "Protocol Labs" as a link to that team's profile
- **AND** "and" then Jane's photo as a circle and "Jane Doe" as a link to her profile
- **AND** each link opens in a new tab

#### Scenario: A match with no picture

- **GIVEN** a co-host that matches one member who has no photo
- **WHEN** a visitor opens the event in the drawer
- **THEN** the co-host shows the generated mark for its name and still links to the member's profile

### Requirement: Unmatched hosts stay plain text

A host with no match SHALL show as its name in plain text, with no picture and no link. That includes a name that matches nobody, a name that matches more than one member or team, and every host when the events API sends no match at all (an older API). Old and new events SHALL look the same.

#### Scenario: A host that matches nobody

- **GIVEN** an event hosted by "PL", which matches no member and no team
- **WHEN** a visitor opens it in the drawer
- **THEN** "Hosted by PL" shows "PL" as plain text with no picture and no link

#### Scenario: A name shared by two teams

- **GIVEN** a host name that the events API returns with no match because two teams have that name
- **WHEN** a visitor opens the event in the drawer
- **THEN** the host is plain text with no picture and no link

#### Scenario: An API without matches

- **GIVEN** the events API sends hosts with no `match` field
- **WHEN** a visitor opens an event in the drawer
- **THEN** every host shows as plain text, as before this change, and the drawer shows no error

### Requirement: Host links in the embed

In the embed, the drawer SHALL show matched hosts as on LabOS, and each host link SHALL open the profile on LabOS in a new tab, never inside the framing site.

#### Scenario: A host link inside another site

- **GIVEN** `/events/embed` framed by another site
- **WHEN** a visitor opens an event hosted by a matched team and presses the team's name
- **THEN** the team's LabOS profile opens in a new tab and the framed page stays on the event

### Requirement: Who hosts links matched hosts

In "Who hosts", a host that the events API matches SHALL show its match picture in place of the events-app logo: a team's logo as the rounded square, a member's photo as a circle. A match with no picture SHALL show the events-app logo, else the generated mark. A press on the row SHALL still set the Host filter. A matched row SHALL end with an arrow link, named "Open <host> profile", that opens the profile in a new tab and does not set the filter. An unmatched row SHALL have no arrow.

#### Scenario: A matched team in Who hosts

- **GIVEN** "Protocol Labs" leads "Who hosts" and matches one team
- **WHEN** a visitor on a 1440px screen looks at the card
- **THEN** its row shows the team's logo, "Protocol Labs", its count and an arrow at the end

#### Scenario: The arrow opens the profile

- **WHEN** the visitor presses the arrow on the Protocol Labs row
- **THEN** the team's profile opens in a new tab
- **AND** the Host filter does not change

#### Scenario: The row still filters

- **WHEN** the visitor presses the Protocol Labs row outside the arrow
- **THEN** the address has `host=Protocol Labs` and only the events Protocol Labs hosts or co-hosts show

### Requirement: Host link analytics

A press on a host link SHALL record `events-host-link-clicked` with `kind` (`member` or `team`) and `surface` (`drawer` or `who-hosts`). From the drawer it SHALL also carry `event_uid` and the drawer's `source`. It SHALL NOT carry the host's name or uid. The Who hosts arrow SHALL NOT also record `events-side-card-clicked` or `events-filters-applied`.

#### Scenario: A host link in the drawer

- **GIVEN** a member opened event A from `/events/all`
- **WHEN** they press a matched team host in "Hosted by"
- **THEN** `events-host-link-clicked` is recorded with `kind` = `team`, `surface` = `drawer`, `event_uid` = A's uid and `source` = `all-events`

#### Scenario: The Who hosts arrow

- **WHEN** a visitor presses the arrow on a matched member's row in "Who hosts"
- **THEN** `events-host-link-clicked` is recorded with `kind` = `member` and `surface` = `who-hosts`
- **AND** no `events-side-card-clicked` and no `events-filters-applied` is recorded

## MODIFIED Requirements

### Requirement: The drawer shows one event as the events app draws it

The drawer SHALL follow the redesigned drawer prototype (LAB-3361, `prototypes/entries/event-drawer-redesign`): 640px wide, the full width on a narrow screen. It SHALL open on one event and show, top to bottom:

1. A toolbar that stays at the top while the drawer scrolls (LAB-3361). On the left: "Copy link", which copies `/events/all?event=<uid>` on the current site and reads "Copied" for two seconds (only its icon on a phone). The drawer SHALL NOT show "Open in PL Events" or another link to the PL events app, also in the embed, because the event data will move to LabOS (LAB-3420). On the right: previous and next, when the page that opened the drawer passes a list of more than one event (see the All Events requirement); then Close.
2. The event's picture as a 56px thumbnail when it has one (on the All Events page and its embed, the event's generated cover when it has none, LAB-3540 section 4), beside the title and "Hosted by <hosts>" ("A and B", "A, B and C"). A host the directory matches to one member or team SHALL show its picture and link to its profile; any other host SHALL be its name as plain text (see "Matched hosts link to their profile", LAB-3639).
3. A date row: a tile with the month and day, then the day ("Thursday, November 19", or "Tue, Dec 1 – Sat, Dec 5" for an event across days) and the time with its zone ("6:00 PM – 9:00 PM · UTC−5"), all in the event's own time zone: the one the event has, otherwise its gathering's, otherwise UTC (LAB-3404). Once the event has ended, a day in a year other than the current one SHALL carry its year (LAB-3418): "Tuesday, November 4, 2025", "Mon, Jun 30 – Fri, Jul 4, 2025", and over New Year a year on each end, "Tue, Dec 30, 2025 – Fri, Jan 2, 2026". Both years are read in the line's own time zone. An event that has not ended SHALL carry no year, and the line SHALL NOT change while the drawer is open. An event whose end is before its start SHALL be on its first day, as on its card, and neither the day nor the time SHALL read backwards. When the dates can't be read, the row SHALL show the events app's date line instead.
4. A place row with a pin tile: the address for an in-person event; "Online" with "Link sent after you register" for an online event ("Online event" once it has ended); the address with "Hybrid, also online" under it for a hybrid event (LAB-3283). When the event has a map link (the events service's `location_url`) and an address, the place text and its arrow SHALL be one link that opens the map in a new tab, as on the PL events app (LAB-3324). An event without a map link, or whose map link is not an `http` or `https` address, SHALL show the place as plain text with no arrow. "Online" SHALL never link to a map.
5. The event's own page (for example its Luma page) when it has one, as a link under the place row (LAB-3271). The link SHALL open in a new tab. It SHALL show the address without `https://`. The row SHALL look like the other fact rows (LAB-3333, LAB-3361): a link icon in a tile like the place row's, then the link text styled like the day line, with no arrow. Only `http` and `https` links SHALL appear in this row or the Register action.
6. An access row when the access is known, with an icon and two lines: "Invite only / The hosts approve each guest", "Paid / Tickets on the host's site" or, on one line, "RSVP to save your spot" (LAB-3283, LAB-3407). The events service's `OPEN` access SHALL read as the last one and never as "Free": it does not say that an event costs nothing. Once the event has ended the row SHALL keep what the event was and drop the ask: "Invite only" as before, "Paid" on one line, and no row in place of "RSVP to save your spot" (LAB-3426). Mode and access SHALL NOT show as badges.
7. The going card, or the ended card once the event has ended (see below).
8. "About": the description, then the focus areas as neutral badges under the label "Focus areas", then the topics as neutral badges, under the label "Topics" when the event also has focus areas (LAB-3404). The events portal tags an event with focus area codes and with topics. The focus areas SHALL show by name, never by code: FA1 "Digital Human Rights", FA2 "Economies & Governance", FA3 "AI & Robotics", FA4 "Neurotech". Every other tag is a topic.
9. "Agenda": a row per session with its time beside its title and description, under a day title ("Tue, 1st Dec") when the agenda spans several days.

A block whose data is empty SHALL be left out rather than shown empty. On a narrow screen the drawer SHALL take the full width.

The place row SHALL show the venue instruction under the venue when both are present (LAB-3454). The event facts SHALL show a Social list with platform labels and links (LAB-3451). The list SHALL use `mailto:` for email and omit unused or invalid handles.

When both links are valid, the page row SHALL show the website and the Registration row SHALL show the registration link (LAB-3456). Register SHALL open `registrationUrl`, then the "Registration" resource, then the website, in that order. The page row SHALL keep the registration link as the fallback when the website is absent (LAB-3334). An ended event SHALL omit the separate Registration row.

#### Scenario: The year of an ended event

- **GIVEN** today is November 25, 2026, and an event that ran on November 4, 2025
- **WHEN** a viewer opens it
- **THEN** its day line reads "Tuesday, November 4, 2025"
- **AND** an event that ended on October 5, 2026, and an upcoming one in January 2027, carry no year

#### Scenario: The year is the line's own

- **GIVEN** an ended event at 9 PM on December 31, 2025 in New York, which is already 2026 in UTC
- **WHEN** a viewer opens it in 2026
- **THEN** its day line reads "Wednesday, December 31, 2025"

#### Scenario: Event with its own page

- **GIVEN** event A with the page `https://lu.ma/labweek-lisbon`
- **WHEN** a viewer opens event A
- **THEN** the drawer shows "lu.ma/labweek-lisbon" under the place row
- **AND** pressing it opens that page in a new tab

#### Scenario: Event without a page

- **GIVEN** event B without a page
- **WHEN** a viewer opens event B
- **THEN** the drawer shows no link row

#### Scenario: Event with a map link

- **GIVEN** event C with the map link `https://www.google.com/maps/search/?api=1&query=Lisbon`
- **WHEN** a viewer opens event C
- **THEN** the address and its arrow are one link to that map
- **AND** pressing it opens the map in a new tab

#### Scenario: Event without a map link

- **GIVEN** event D without a map link
- **WHEN** a viewer opens event D
- **THEN** the drawer shows the address as plain text with no arrow

#### Scenario: Event with focus areas and a topic

- **GIVEN** an event tagged `FA3`, `FA4` and "Conference"
- **WHEN** a viewer opens it
- **THEN** About shows "AI & Robotics" and "Neurotech" under "Focus areas", and "Conference" under "Topics"

#### Scenario: Event with its own time zone

- **GIVEN** an event with the time zone `America/Chicago` in a gathering that has none
- **WHEN** a viewer opens it
- **THEN** the date row shows the Chicago day and time

#### Scenario: Event with agenda and tags

- **GIVEN** an upcoming in-person event with `OPEN` access, two tags, one host, a description and a two-day agenda
- **WHEN** a member opens it
- **THEN** the drawer shows the title, "Hosted by" the host, the date tile with the days and the time, the address, "RSVP to save your spot" on one line, the description with both tags under it, and both agenda days
- **AND** no mode or access badge

#### Scenario: Hybrid event

- **GIVEN** a hybrid event in Lisbon
- **WHEN** a viewer opens it
- **THEN** the place row reads the Lisbon address with "Hybrid, also online" under it

#### Scenario: Access unknown

- **GIVEN** an event whose access is not known
- **WHEN** a viewer opens it
- **THEN** the drawer shows no access row

#### Scenario: Event without agenda or tags

- **GIVEN** an event that has no agenda and no tags
- **WHEN** a member opens it
- **THEN** the drawer shows no Agenda block and no tags row
- **AND** the rest of the event shows as usual

#### Scenario: No link to the PL events app

- **GIVEN** event A whose events-app id is `abc`, and the PL events app has an address
- **WHEN** a viewer opens event A, on All Events or in the embed
- **THEN** the drawer shows no "Open in PL Events" and no link to the PL events app

#### Scenario: Copying the link

- **WHEN** a viewer opens event A and presses "Copy link"
- **THEN** `/events/all?event=<A's uid>` on the current site is on the clipboard
- **AND** the button reads "Copied" for two seconds

#### Scenario: Event no longer available

- **GIVEN** an event that was deleted after the card was drawn
- **WHEN** a member opens it
- **THEN** the drawer says the event is no longer available, with a way to close it

#### Scenario: The event fails to load

- **GIVEN** the request for the event fails for a reason other than a missing event
- **WHEN** a member opens it
- **THEN** the drawer says it couldn't load the event, with "Try again" and a way to close it

### Requirement: Who hosts

From 1200px, the List's side column SHALL end with a "Who hosts" card on both tabs (LAB-3576). It SHALL count, for each host, the events that start from one year before today on, past and upcoming, where it is the host or a co-host, and list the top 4 by that count (then by name), each row with the host's picture, its name and "N events" ("1 event"). The picture SHALL be the match picture for a matched host (see "Who hosts links matched hosts", LAB-3639), else the events-app logo, else a generated mark. A press on a row SHALL set the Host filter to that host alone. Under the rows, "See all contributors" SHALL lead to `/events/contributors`. The card SHALL NOT show when fewer than 2 hosts have 2 or more events in that span (the data check LAB-3571 is still open), below 1200px, in Calendar, in Map or in the embed. It counts every event, not only the filtered ones; a host may be a team, a member or a name that matches neither. It SHALL show only once past events have loaded, and SHALL NOT show while they load or when they fail to load, so it never counts the live and upcoming events alone.

#### Scenario: Frequent hosts

- **GIVEN** in the past year and upcoming: Protocol Labs hosts 6 events, Filecoin Foundation 4, IPFS Foundation 2 and five other hosts 1 each
- **WHEN** a visitor opens `/events/all` on a 1440px screen
- **THEN** "Who hosts" lists Protocol Labs 6 events, Filecoin Foundation 4 events, IPFS Foundation 2 events and one of the single-event hosts by name, with "See all contributors"

#### Scenario: Pick a host

- **WHEN** the visitor presses the Protocol Labs row
- **THEN** the address has `host=Protocol Labs` and only the events Protocol Labs hosts or co-hosts show, with its chip

#### Scenario: Too few repeat hosts

- **GIVEN** only one host has 2 or more events in the span
- **WHEN** a visitor opens the page
- **THEN** there is no "Who hosts" card
