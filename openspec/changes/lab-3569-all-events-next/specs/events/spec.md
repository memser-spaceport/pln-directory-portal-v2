# Spec Delta

## MODIFIED Requirements

### Requirement: The page header

The page SHALL open with the title "Events" and the description "Meetups and conferences across the Protocol Labs network." (LAB-3420). The title, the description, the toolbar and the pill rows SHALL sit on white, and the events below them on the page's grey (LAB-3576, the prototype's `?head=white`). The page SHALL NOT show "Open PL Events" or another link to the PL events app on any screen size, because the event data will move to LabOS (LAB-3420).

"Submit an event" SHALL NOT be in the header (LAB-3576). It SHALL be the filled primary (blue) button with a plus, in the sticky bars, so it stays on screen while the events scroll: at the end of the toolbar from 1024px, and at the end of the Filters bar below 1024px. It SHALL show for a signed-in member only; a signed-out visitor SHALL NOT see it (any signed-in member can submit an event). With `NEXT_PUBLIC_EVENTS_LOCAL_SUBMIT` on (LAB-3278), it SHALL open `/events/submit` in the same tab, and the header SHALL show "My Submissions" for a signed-in member, on the description's line with a forward arrow, which opens `/events/mine`. With it off, "Submit an event" SHALL lead where the production submit link leads today, in a new tab, and there SHALL be no "My Submissions". The embed SHALL show neither.

#### Scenario: No link to the PL events app

- **WHEN** a visitor opens `/events/all` on a phone or a wider screen
- **THEN** the header shows "Meetups and conferences across the Protocol Labs network."
- **AND** the page shows no "Open PL Events" link

#### Scenario: Submit an event stays on screen

- **GIVEN** a signed-in member on a 1440px screen
- **WHEN** they scroll the List down
- **THEN** the filled blue "Submit an event" stays at the end of the stuck toolbar
- **AND** on a phone it stays at the end of the stuck Filters bar

#### Scenario: Submit an event

- **GIVEN** a build with `NEXT_PUBLIC_EVENTS_LOCAL_SUBMIT` off and a signed-in member
- **WHEN** they press "Submit an event"
- **THEN** they go to the same submit address as the current Events menu link

#### Scenario: Submit an event in LabOS

- **GIVEN** a build with `NEXT_PUBLIC_EVENTS_LOCAL_SUBMIT=true` and a signed-in member
- **WHEN** they press "Submit an event"
- **THEN** `/events/submit` opens in the same tab

#### Scenario: Signed-out header

- **GIVEN** a build with `NEXT_PUBLIC_EVENTS_LOCAL_SUBMIT=true` and a signed-out visitor
- **WHEN** they open `/events/all` on a phone or a wider screen
- **THEN** the page shows no "Submit an event" and no "My Submissions"

### Requirement: Near you shows events in the member's city

From 1200px, the List's Live & upcoming tab SHALL show a compact "Near you" card in the side column under the side calendar, in the List's fifth column, after "You're going" (LAB-3540 section 0.1; LAB-3576). Below 1200px, where there is no side column, the same card SHALL sit above the list, after "You're going" (LAB-3576). It SHALL show for a signed-in member only, while no city is picked; other filters SHALL NOT hide it. It SHALL NOT show on Past, in Calendar, in Map or in the embed. There SHALL be no "Browse by city" tiles or list heading above the list. The location's most specific part is used: its city, else its metro area, region or country (a location may hold no city; a city-state such as Singapore is saved as a country only).

- With upcoming events in that place: the heading "Near you in <city>", led by a pin icon (LAB-3576), with "Change", up to 3 rows, soonest first, and "All <city> events", which picks that city. A row SHALL have the team profile's date tile (month over day), the event name and the place under it, and no picture or tags. A press on a row SHALL open the event.
- With no upcoming event there: "Near you in <city>" with the pin, "Nothing coming up in <city> yet." and "Change location".
- With no location on the profile: "See events near you", "Add your location to your profile and we'll show what's coming up nearby." and "Add location".

"Add location" SHALL be a link to the member's own profile, `/members/<uid>`, where they add their location (LAB-3540 section 0.1). "Change" and "Change location" SHALL open the "Your location" dialog (LAB-3394): the profile's own Location field (place search), the line "This also updates the location on your profile.", the profile field's PLAA warning for a member with PLAA access, and Cancel and Save. Save SHALL be possible only once a place is picked and the member's current profile has loaded (a failed load SHALL say so), and SHALL write the member's profile location as the profile's Location field writes it (city; region from the place's metro area; country), keeping every other profile field. After a save the page SHALL reload its data, so Near you follows the new place. A refused save SHALL keep the dialog open with an error. Focus SHALL move into the dialog on open and back to the button that opened it on close.

#### Scenario: Member in Lisbon

- **GIVEN** a signed-in member whose profile city is Lisbon, and 4 upcoming events in Lisbon
- **WHEN** they open `/events/all` on a 1440px screen
- **THEN** the Near you card under the side calendar shows the 3 soonest Lisbon events, each with a date tile
- **AND** "All Lisbon events" picks Lisbon

#### Scenario: Member whose location has no city

- **GIVEN** a signed-in member whose profile location is the country "Slovenia", with no city, and no upcoming event there
- **WHEN** they open the page
- **THEN** the card says "Nothing coming up in Slovenia yet." with "Change location"

#### Scenario: City-state saved as a country

- **GIVEN** a signed-in member whose profile location is the country "Singapore", with no city, and an upcoming event in Singapore
- **WHEN** they open the page
- **THEN** the page shows "Near you in Singapore" with that event

#### Scenario: Member with no location

- **GIVEN** a signed-in member whose profile has no location
- **WHEN** they open `/events/all`
- **THEN** the card shows "See events near you" with "Add location"
- **AND** "Add location" links to the member's profile, `/members/<uid>`

#### Scenario: Member changes their location from Near you

- **GIVEN** a signed-in member in Lisbon with upcoming Lisbon events, and upcoming events in Berlin
- **WHEN** they press "Change" beside "Near you in Lisbon", pick Berlin and press Save
- **THEN** their profile location is Berlin
- **AND** the page shows "Near you in Berlin"

#### Scenario: Near you belongs to the List's Live & upcoming

- **GIVEN** a signed-in member in Lisbon with upcoming Lisbon events
- **WHEN** they apply the Mode filter
- **THEN** the Near you card stays
- **AND** it does not show on Past, in Calendar or in Map

#### Scenario: A chosen city replaces Near you

- **GIVEN** a signed-in member in Lisbon
- **WHEN** they pick Dubai in the City filter
- **THEN** the Dubai city header shows and Near you does not

#### Scenario: Signed out

- **WHEN** a signed-out visitor opens `/events/all`
- **THEN** the Near you card does not show

#### Scenario: Near you on a phone

- **GIVEN** a signed-in member in Lisbon with upcoming Lisbon events
- **WHEN** they open `/events/all` on a 390px screen
- **THEN** the "Near you in Lisbon" card, with its pin, sits above the list

### Requirement: A chosen city has a header

A city is picked with a location pill, in the City filter or with "All <city> events" (LAB-3540 removed the Browse by city tiles; LAB-3576 added the pills). In List, a picked city SHALL have a header above the list (LAB-3540 section 5): the city's generated art with its three-letter code, "← All cities", the city's name, its event count ("3 live & upcoming events", LAB-3425), its date range and, when every event in the list shares one UTC offset, "Times in <city> time (UTC+1)" (none when the offsets differ; LAB-3418 design decision P13). Every view SHALL show only that city's events. Calendar and Map SHALL show no city header (LAB-3375): a picked city SHALL show there as its location pill, on (LAB-3576; no longer a chip). The word "Gatherings" SHALL NOT appear on the page.

#### Scenario: Choosing a city

- **GIVEN** upcoming events in 7 cities
- **WHEN** a visitor picks Dubai in the City filter
- **THEN** the page shows the Dubai header and only Dubai events
- **AND** with one event there, the header's count reads "1 live & upcoming event"

#### Scenario: Leaving the city

- **GIVEN** the page is scoped to Dubai
- **WHEN** the visitor presses "← All cities"
- **THEN** every city's events show again, the City filter is cleared and "All locations" is on

### Requirement: The toolbar and filters

A toolbar, right under the page header (Polina's design, 2026-11-20; LAB-3374), SHALL show what the view shows, a Filters button, the view switch List · Calendar · Map, offering only the views this build has (no switch while there is one), and Share (see below). In every view it SHALL start with the tabs Live & upcoming | Past, each with the number of its events that match (LAB-3418, see below; in Calendar too since LAB-3460, where the tab follows the calendar). The Live & upcoming | Past tabs SHALL be the design system's line tabs (LAB-3576): they pick which events show, so they no longer wear the view switch's look. The view switch and Week | Month in the Calendar SHALL look like the design system's enclosed tabs (LAB-3425): a grey track of short tabs with 4px between them, the active one white. The view switch's tabs SHALL be 24px tall in a 32px track, so the toolbar has one control height with its 32px buttons (LAB-3576); Week | Month's SHALL stay 26px in a 34px track. The view switch's track SHALL be darker than the page's grey; Week | Month SHALL keep the design system's track colour, on the white calendar card. All of them SHALL be tab lists to assistive technology, each tab SHALL be reachable with the keyboard and SHALL show its focus, and no tab's label SHALL wrap. The toolbar SHALL stay in view under the navbar with the pill rows, as one sticky block (see "The sticky head and the pill rows"). From 1024px it SHALL end with "Submit an event" for a signed-in member (see "The page header"). The filter rail SHALL be closed when the page loads, on every screen size (LAB-3576; this reverses LAB-3540 section 0.3). The toolbar's filter button SHALL read "More filters"; it SHALL open the rail and close it again, and its badge SHALL count the applied filters other than Focus area and City, which the pill rows show (no badge at 0). The rail SHALL have a control that closes it and "Clear All". While the rail is closed, each applied filter but Focus area and City SHALL show as a removable chip under the toolbar; the pill rows show those two (LAB-3540, LAB-3576). The filters SHALL be, in this order (LAB-3540 section 0.4): search (event name, host, city, focus area name or topic), Focus area (the four focus areas in the events portal's order, by name; the address keeps the code, `focus=FA4`), Host (any of the event's hosts), City, Topic (every other tag; LAB-3404), Mode (In person, Online, Hybrid; LAB-3370), Access type (RSVP, Paid, Invite only; the address keeps `access=Free` for RSVP, so links and embeds made before LAB-3407 still work), and last Show: "Events I'm going to" (signed-in members only) and "Featured events" (LAB-3339). Topic and Host SHALL have a search box. A Topic or Host list with more than 5 values SHALL have "Show all (N)" and "Show less". On Live & upcoming both SHALL start with every value; on Past, Host SHALL start with 5 values and Topic with every value (LAB-3552). A tab switch SHALL start the Host list again as that tab starts it and SHALL keep the picked hosts. A picked value SHALL stay in the list when it collapses. Values within one filter SHALL match any (OR); different filters SHALL all apply (AND). A filter list with fewer than 2 values in the loaded events SHALL NOT show, unless it is applied; so Access type, Focus area, Topic and Host stay hidden while the events carry no details. "Featured events" SHALL NOT show when no event of the tab on show is featured, unless it is applied; it counts as one filter, shows a chip and goes into an Embed link. Filters and the view SHALL be kept in the page address, so a copied link reopens the same view and filters, and switching view SHALL keep the filters. On phones and tablets (below 1024px) the filters SHALL open as a bottom sheet from the Filters bar's button, whose count follows the same rule as "More filters".

#### Scenario: The rail starts open on desktop

The name is kept from LAB-3540; since LAB-3576 the rail starts closed.

- **WHEN** a visitor opens `/events/all` on desktop
- **THEN** the filter rail is closed and the toolbar shows "More filters"
- **AND** "More filters" opens it, and a second press closes it

#### Scenario: More filters counts what the pills don't show

- **GIVEN** `/events/all?focus=FA4&city=Lisbon&mode=Online`
- **WHEN** the page loads
- **THEN** "More filters" shows 1, the only chip is "Online", and the Neurotech and Lisbon pills are on

#### Scenario: Filter survives a view switch

- **GIVEN** the Mode filter set to Online
- **WHEN** the visitor switches from List to Calendar
- **THEN** the calendar shows only online events and the Mode chip stays

#### Scenario: Removing a chip

- **GIVEN** the rail is closed with the chips "Hybrid" and "Protocol Labs", and the Lisbon pill on
- **WHEN** the visitor removes "Protocol Labs"
- **THEN** every hybrid event in Lisbon shows, and "More filters" reads 1

#### Scenario: Filter by host

- **GIVEN** upcoming events hosted by Protocol Labs and by Filecoin Foundation
- **WHEN** the visitor picks Host "Protocol Labs"
- **THEN** only the events Protocol Labs hosts or co-hosts show, with a "Protocol Labs" chip

#### Scenario: Long host list on Past

- **GIVEN** 12 hosts in the past events
- **WHEN** the visitor opens the rail on Past
- **THEN** the Host list shows 5 hosts and "Show all (12)"
- **AND** "Show all (12)" shows all 12 hosts and "Show less", and "Show less" shows 5 again with the picked hosts still ticked

#### Scenario: Filter by focus area

- **GIVEN** upcoming events tagged `FA3` and `FA4`
- **WHEN** the visitor picks Focus area "Neurotech"
- **THEN** only the events tagged `FA4` show, the "Neurotech" pill is pressed, and the address has `focus=FA4`

#### Scenario: No details yet

- **GIVEN** upcoming events whose access, tags and hosts are all empty
- **WHEN** the visitor opens the rail
- **THEN** it shows no Access type, Focus area, Topic or Host section

#### Scenario: Events I'm going to

- **GIVEN** a signed-in member going to 2 upcoming events
- **WHEN** they turn on "Events I'm going to"
- **THEN** the page shows those 2 events only

#### Scenario: Featured events

- **GIVEN** one featured event and two that are not
- **WHEN** the visitor turns on "Featured events"
- **THEN** only the featured event shows

#### Scenario: No event is featured

- **GIVEN** no event of the tab on show is featured
- **WHEN** the visitor opens the filter rail
- **THEN** there is no "Featured events" switch

#### Scenario: Nothing matches

- **GIVEN** filters that match no event
- **WHEN** the view loads
- **THEN** it says "No live or upcoming events match" and offers "Show all events", which clears every filter and keeps the view and an open event

#### Scenario: Events fail to load

- **GIVEN** the upcoming events request fails
- **WHEN** a visitor opens `/events/all`
- **THEN** the header stays, and the page says the events couldn't load, with "Try again"

### Requirement: The focus area pills and colours

Under the toolbar, in List, Calendar and Map, a row of pills SHALL show "All focus areas", then all four focus areas, in the events portal's order (FA1 to FA4), each with its colour dot, name and count in the tab on show (LAB-3540 section 1, the prototype of 2026-12-04). A focus area with no events in the tab on show SHALL keep its pill, with the count 0 (LAB-3550): there are only four. A pick of only such areas SHALL show the tab's empty state. The pills SHALL be part of the sticky head, with the location pills under them (see "The sticky head and the pill rows", LAB-3576). The pills SHALL be the Focus area filter: a press SHALL add or remove that area in `?focus=`, more than one can be on, and "All focus areas" SHALL clear them. The rail's Focus area section SHALL keep its own rule: the values with events, and any picked value. In Calendar the tab follows the month or week on show (LAB-3460): on a past one, the pills and the rail's Focus area section SHALL show the areas and counts of every past event, and on any other one those of the live and upcoming events (LAB-3540 QA). The rail's other filters SHALL keep the live and upcoming events in Calendar, as before. A pill SHALL tell assistive technology whether it is on. The embed SHALL have no pills.

Each focus area SHALL have a colour (LAB-3540 section 2): Digital Human Rights `#e8890c`, Economies & Governance `#0a9952`, AI & Robotics `#7b4dff`, Neurotech `#e0457b`; an event with no focus area SHALL be grey `#8897ae`. These are page constants, not design system tokens. An event with more than one area SHALL take the colour of the first area the page is filtered to, else its own first area. Month bars SHALL have a 12% wash of the colour and, on the bar where the event starts, a left border in the colour. Week cards SHALL have a 10% wash on white. Map event pins and the rows under the map SHALL have a colour dot.

#### Scenario: A focus area with no events (LAB-3550)

- **GIVEN** Live & upcoming has events in AI & Robotics and Neurotech only
- **WHEN** the visitor opens All Events, and then Past, which has no events
- **THEN** the pills show "All focus areas", "Digital Human Rights 0", "Economies & Governance 0", and AI & Robotics and Neurotech with their counts; on Past all four show at 0
- **AND** a press on "Economies & Governance" alone shows "No live or upcoming events match", with the pill on

#### Scenario: A shared link with a focus area that has no events (LAB-3550)

- **WHEN** the visitor opens `/events/all?focus=FA1|FA4` and no event has FA1
- **THEN** the "Digital Human Rights" and "Neurotech" pills are on, and the Neurotech events show

#### Scenario: Pick two focus areas

- **GIVEN** upcoming events tagged AI & Robotics and Neurotech
- **WHEN** the visitor presses "Neurotech" and then "AI & Robotics"
- **THEN** the events of both show, the address has `focus=FA3|FA4`, and the rail shows both checked
- **AND** "All focus areas" clears them

#### Scenario: A past Calendar month has the past areas

- **GIVEN** live events tagged Digital Human Rights and past events tagged AI & Robotics
- **WHEN** the visitor steps the Calendar to a month that ended before today
- **THEN** Past is selected, and the pills and the rail's Focus area offer AI & Robotics with its past count
- **AND** stepping back to this month offers Digital Human Rights again

#### Scenario: A filtered area colours a two-area event

- **GIVEN** an event tagged AI & Robotics and Neurotech
- **WHEN** the visitor opens Month with `focus=FA4`
- **THEN** its bar is Neurotech's colour
- **AND** with no focus filter it is AI & Robotics's colour

#### Scenario: The pills stay in view (LAB-3550)

- **WHEN** the visitor scrolls the List on desktop
- **THEN** the toolbar, the focus area pills and the location pills stay under the navbar, and the date labels and the side calendar stick under them
- **AND** on a phone the pill rows and the Filters bar stay under the navbar until the visitor scrolls down (see "The sticky head and the pill rows")

### Requirement: Focus tags and covers on cards

A List card SHALL show each of the event's focus areas as a tag with its colour dot under the title, the filtered areas first (LAB-3540 section 3). An event with no focus area SHALL have no tag row. An event with no photo SHALL show a generated cover in place of the grey placeholder, on List cards, Week cards across days and map pins (LAB-3540 section 4). The cover SHALL be the 3D-shape cover of the prototype's `CoverArt` (LAB-3576, the directory banners' style): a two-stop wash, three blurred blobs, one big figure with depth and a lit face, cropped by the edges, and a fine grain on top. The figure SHALL be one of five: an arch, a ring, a four-leaf, a quarter swoosh, or a single cube seen from its corner, pushed into the bottom-right corner. Its colours SHALL be tone on tone from the event's lead focus area (deep, mid and light: AI & Robotics `#5a1dff` `#8b7bff` `#d6c9ff`; Neurotech `#e0457b` `#ff6f9e` `#ffd0e0`; Economies & Governance `#0a9952` `#36d6a6` `#bff8df`; Digital Human Rights `#e8890c` `#ff9b4a` `#ffe2b0`), else one of the banners' brand blue and green sets. The event's uid SHALL seed the figure, its place, turn and size, the wash angle and the colour set, so the cover is the same on every visit and neighbours differ. The same cover SHALL fill a square thumbnail and a wide crop. A chosen city's header SHALL keep its LAB-3540 art. Pictures SHALL have no outline. The card SHALL have 24px padding and gaps (section 7). The event drawer that the All Events page and its embed open SHALL show the same cover as its thumbnail. Other pages share the drawer: on them, an event with no picture SHALL still have no thumbnail.

#### Scenario: A stable cover

- **GIVEN** an event with no photo
- **WHEN** the visitor opens the List twice
- **THEN** the card shows the same generated cover both times

#### Scenario: Every figure, including the cube

- **GIVEN** enough events with no photo that their uids pick all five figures
- **WHEN** the visitor opens the List
- **THEN** each card shows one of the arch, ring, four-leaf, quarter swoosh or the corner cube, in its focus area's hues

#### Scenario: A cover in a Neurotech event's hues

- **GIVEN** an event with no photo tagged Neurotech only
- **WHEN** the visitor opens the List
- **THEN** its cover's wash, blobs and figure are pinks from `#e0457b` to `#ffd0e0`, with no violet shape

### Requirement: The List view

The List view SHALL be the default. On Live & upcoming it SHALL group events by start day, soonest first. Each day SHALL have a date label (for example "Dec 3 / Thursday"), at the size of a card's time line, that stays in view while its events scroll. From 1200px the side column SHALL be 320px wide, 24px from the cards, which SHALL take the rest (LAB-3576); below 1200px there is no side calendar and the cards SHALL fill the width (LAB-3425). The side calendar SHALL show one month, Monday first, with "‹ ›" to step months, today marked, and each day of the list as a button. A press on a day SHALL scroll the list to it. The day at the top of the list SHALL be marked as current, and the month SHALL follow the list as it scrolls. Under the month it SHALL say "N days with events this month". It SHALL stay in view under the sticky head, scrolling on its own when its cards are taller than the screen, with the side column's cards under it, in this order: "You're going" (or "You went"), Near you, "Who hosts" (LAB-3576), and SHALL NOT show in the embed. Below 1200px "You're going" and Near you SHALL sit above the list instead, and "Who hosts" SHALL NOT show; a link with `?event=<uid>` SHALL still scroll to the event's card in the list, not to its row in those cards. The loading state SHALL have the same width, and its dates SHALL be as tall as the list's, on phones too. Each card SHALL show: the start time in the event's time zone with its UTC offset, and "Day n of m" for a multi-day event, where n SHALL always be from 1 to m, also when the viewer's day is already past the event's last day; the title; its focus area tags; the host when known; the place ("Online" for an online event, the city with "also online" for a hybrid one); the going count with up to 3 faces when the event shows attendance; and the picture, or the generated cover. Its photos (the picture, the hosts' and the faces) SHALL load only near the screen, in room kept for them, as they SHALL on Week cards and the map's lists (LAB-3418). On phones the date SHALL sit above its cards.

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
- `events-view-changed` with `view` (`list`, `calendar` or `map`) and, for the calendar, `mode` (`week` or `month`);
- `events-when-changed` with `when` (`upcoming` or `past`) and `view`, when the visitor switches tabs (LAB-3418);
- `events-year-changed` with `year` (`2025` or `all`) and `view`, when the visitor picks a year or "All years" on Past (LAB-3418), presses "Show all N past events" (`all`) or "Show all events" in Past's empty state (`all`, unless the year was already `all`). Picking "Most recent" (LAB-3540) SHALL record nothing: it has no approved value;
- `events-filters-applied` with the filter `key` (any of the page's filters: `search`, `focus`, `host`, `city`, `topic`, `mode`, `access`, `going` or `featured`) and its `values`, for every filter change whichever control made it (the rail, a chip, a focus area or location pill, a Who hosts row, "Clear all"), once that filter has been still for 300ms; "Clear all" records each filter it empties, with no values;
- `events-city-selected` with `city` and `from` (`tile`, `filter`, `near-you` or `pill`), in addition, whenever a single city is chosen; `pill` when a location pill makes it the only city (LAB-3576).
- `events-past-unfolded` with `count` (the past events it shows), when the bar above the List unfolds the recent past on Live & upcoming (LAB-3576); folding records nothing;
- `events-side-card-clicked` with `card` (`going` or `hosts`) and `action` (`event`, `profile`, `host` or `contributors`), when a row or link of "You're going" / "You went" or "Who hosts" is pressed (LAB-3576); a host row also records the Host filter change as `events-filters-applied` with `key` = `host`;
- `events-share-banner-link-copied` with `view` and `filters_count`, when the share banner's "Copy link" copies the link (LAB-3576); its "Embed" opens the Embed dialog, whose own events record the rest. The toolbar Share menu's "Copy link" still records nothing.
- `events-location-dialog-opened` with `from` (`add`, `change` or `no-events`), when a Near you row opens the "Your location" dialog, and `events-location-saved` with the same `from` when a location is saved there (LAB-3394);
- `events-embed-link-copied` with `view`, `filters_count` (the applied values the link carries) and `details` (`embed`, or `labos` when ticked, LAB-3392), when Copy link in the Embed dialog copies the link (LAB-3352, LAB-3365);
- `events-embed-code-copied` with `view`, `filters_count` and `details`, when Copy code copies the iframe code (LAB-3365);
- `events-embed-viewed` with the `view` it opened on, `referrer_host` (the framing site's host, or null) and `details` (`embed` or `labos`), once per load of `/events/embed`, but not for the Embed dialog's preview, where LabOS frames itself (LAB-3365).

No filter event SHALL be recorded for filters read from the address on landing, and a later change to another param (the view, the open event) SHALL NOT cancel a pending filter event.

#### Scenario: Opening an event from the list

- **WHEN** a visitor opens event A from the List view
- **THEN** `event-drawer-opened` is recorded with `event_uid` = A's uid and `source` = `all-events`

### Requirement: Live & upcoming and Past

In every view the toolbar SHALL start with the tabs "Live & upcoming" and "Past" (LAB-3418, Polina's design on LAB-3424; Calendar since LAB-3460), as the design system's line tabs (LAB-3576): the selected one in brand blue with a 2px brand underline on the toolbar's hairline, each with its count in the design system's badge, which turns brand on the selected tab. Live & upcoming SHALL be the default; `?when=past` in the address SHALL open Past, and a link with it SHALL show Past from its first paint, in the page and in the embed: the server's HTML SHALL have Past's tab, view, filters and loading state, with no past event in it, and SHALL open no drawer. The server's HTML of any other address, the Calendar's too, SHALL be the plain page's. `when` is not a filter: it SHALL NOT count as one, show a chip or be cleared with the filters, and it SHALL mean nothing in Calendar, where the tab follows the calendar instead and is never written to the address; List and Map go by the address's `when` again. Both counts SHALL follow the filters, whichever tab is on. Until past events have loaded, and when they fail to, Past SHALL have no count, and its tab SHALL keep the room of a three-digit one, so the tabs are as wide after a failure as before. With its count, the tab SHALL have the same padding as the other, the first starting on the content edge, and on phones the label and the count SHALL be centred in it. Switching tabs SHALL change only what is under the toolbar: the toolbar's controls SHALL NOT move, nor when the count comes, except by the count's own difference from the room kept for it. The filters' options and their counts SHALL come from the events of the tab on show. Below 640px the tabs SHALL fill the row in equal halves, and their labels SHALL NOT wrap; the year and Embed SHALL be on the row under them, on every tab. In List and Map, Back and Forward SHALL bring back the tab of that address, and a tab chosen after them SHALL be in the address again.

In Calendar (LAB-3460, Polina's prototype of 2026-11-26) the selected tab SHALL follow the month or week on show: one that ended before today SHALL select Past, any other Live & upcoming, as the visitor steps back and forth, picks a month, or opens a link with `month=`. A press on Past SHALL move the calendar to the latest past event that matches, capped at the last month (in Month) or week (in Week) that ended before today, so the period it lands on is wholly past; a press on Live & upcoming SHALL move it to today. A press on the tab already selected SHALL move it too. Both counts SHALL be the List's: every year's past events under the filters, with no year. Before past events have loaded, and when they fail to, a press on Past SHALL land on the last month or week that ended before today (or on the latest past event the page already knows); the calendar SHALL NOT move when they come. A press SHALL ask for nothing. Only a press that switches the tab SHALL be recorded (`events-when-changed` with `view` = `calendar`); stepping, a month picked, or a press on the tab already selected SHALL record nothing. When the filters leave the Calendar with nothing to show (its empty state), Live & upcoming SHALL be selected, and a press on either tab SHALL move and record nothing. Calendar SHALL show no year dropdown: its month picker jumps years, and Embed alone is on the row under the tabs on phones. Back and Forward SHALL bring back the month of that address, and the tab follows it (see the Calendar view).

#### Scenario: Switch to Past

- **GIVEN** 4 live and upcoming events and 577 past ones
- **WHEN** a visitor opens `/events/all` and presses "Past 577"
- **THEN** the past events show, the address has `when=past`, and the toolbar has not moved

#### Scenario: A link to Past

- **GIVEN** `/events/all?when=past&year=2025&view=map&city=Paris`, or the embed with the same query
- **WHEN** a visitor opens it on a slow connection
- **THEN** the first thing painted is Past loading, with Map selected and the city's chip on the page, and never Live & upcoming
- **AND** the server has loaded no past event for it

#### Scenario: The count does not come

- **WHEN** past events fail to load
- **THEN** the tabs are as wide as while they were loading

#### Scenario: Counts follow the filters

- **GIVEN** no upcoming and 2 past events in Paris
- **WHEN** the visitor filters by Paris
- **THEN** the tabs read "Live & upcoming 0" and "Past 2"

#### Scenario: Clearing the filters keeps Past

- **GIVEN** `/events/all?when=past&mode=Online`
- **WHEN** the visitor presses "Show all events" or "Clear all"
- **THEN** every past event shows, and the address still has `when=past`

#### Scenario: Past, Back, Past

- **GIVEN** a visitor who pressed Past, then Back
- **WHEN** they press Past again
- **THEN** the address has `when=past`

#### Scenario: Calendar's tab follows the month on show

- **GIVEN** `/events/all?when=past&view=calendar&cal=month` on November 25, with 3 live and upcoming and 4 past events
- **WHEN** the visitor opens it
- **THEN** the tabs read "Live & upcoming 3" and "Past 4", Live & upcoming is selected, and there is no year dropdown
- **AND** after "Previous month", October shows and Past is selected; after "Next month", Live & upcoming again

#### Scenario: A press on Past in Calendar

- **GIVEN** the Calendar in Month on November 25, with the latest past event on November 12
- **WHEN** the visitor presses Past
- **THEN** October shows, the last month wholly past, and Past is selected
- **AND** in Week the week of November 12 shows
- **AND** after two steps back, a second press on Past shows October again, and Live & upcoming shows November

#### Scenario: A press on Past before past events have loaded

- **GIVEN** the Calendar in Month on November 25, while past events load
- **WHEN** the visitor presses Past, which has no count
- **THEN** October shows with Past selected, and stays when past events come

## ADDED Requirements

### Requirement: The sticky head and the pill rows

The toolbar, the Filters bar (below 1024px), the focus area pills and the location pills SHALL stick under the navbar as one block in List, Calendar and Map while the events scroll (LAB-3576). The block's height changes (rows wrap, chips come and go), so it SHALL be measured: the List's date labels, the side calendar and every scroll target (a day pressed in the side calendar, the Today rule, the live list) SHALL sit under its resting bottom. Once it floats over the events it SHALL draw a shadow under it.

From 1024px the block SHALL be the toolbar, then the focus area pills, then the location pills. Below 1024px the pill rows SHALL sit above the Filters bar, and the Live & upcoming | Past tabs SHALL scroll away under the navbar. While the visitor scrolls down, the block SHALL slide up until only the Filters bar stays under the navbar; scrolling up (or reaching the top of the page) SHALL bring the pill rows back. The slide SHALL move only the block, never the events below it. The embed SHALL have no pill rows and no sticky block beyond what it has today.

#### Scenario: Desktop

- **WHEN** a visitor scrolls the List on a 1440px screen
- **THEN** the toolbar, the focus area pills and the location pills stay under the navbar
- **AND** each day's date label and the side calendar stick under them, and a day pressed in the side calendar lands under them

#### Scenario: Phone, scrolling down and up

- **GIVEN** a 390px screen
- **WHEN** the visitor scrolls the List down
- **THEN** the pill rows slide away and only the Filters bar with "Submit an event" stays under the navbar
- **AND** when they scroll up a little, the pill rows come back and the cards do not jump

### Requirement: The location pills

Under the focus area pills, in List, Calendar and Map, a row of location pills SHALL show "All locations", led by a pin icon, then the cities with in-person or hybrid events in the tab on show, the most events first (then by name), each with its count (LAB-3576). Online events have no city and SHALL NOT count. The first six cities SHALL show; when there are more, "+N cities" ("+1 city") SHALL show the rest in the same row. A picked city SHALL always show, also when it is past the first six. The pills SHALL be the City filter: a press SHALL add or remove that city in `?city=`, more than one can be on, and "All locations" SHALL clear them; the rail's City section SHALL show the same selection. One picked city in List SHALL still show its city header. The pills SHALL use the focus area pills' style, and SHALL tell assistive technology whether each is on. On phones the row SHALL scroll sideways. The embed SHALL have no location pills.

#### Scenario: Pick a city from the row

- **GIVEN** upcoming events in Lisbon (3), Berlin (2) and New York (1)
- **WHEN** the visitor presses "Berlin 2"
- **THEN** only Berlin events show, the address has `city=Berlin`, the Berlin header shows in List, and the rail's City section has Berlin checked
- **AND** "All locations" clears it

#### Scenario: More than six cities

- **GIVEN** upcoming events in nine cities
- **WHEN** the visitor opens `/events/all?city=Dubai`, where Dubai has the fewest events
- **THEN** the row shows the six busiest cities, Dubai (on) and "+2 cities"
- **AND** "+2 cities" shows the other two

#### Scenario: Online events

- **GIVEN** 4 upcoming events, of which 2 are online
- **WHEN** the visitor opens the page
- **THEN** the location pills count only the 2 in-person and hybrid events

### Requirement: The recent past opens above today

On the List's Live & upcoming tab, when there are past events that match, a dashed full-width bar SHALL sit above the list (LAB-3576, the R&D mock of 2026-12-08). It SHALL read "Show the 10 most recent past events" when more than 10 past events match, else "Show the N past events" ("Show the past event" for one). It SHALL NOT show before past events have loaded, when they fail to, when none matches, on Past, in Calendar, in Map or in the embed. A press SHALL unfold the most recent past events that match (at most 10) above the live list, oldest first, so time runs down to a "Today · <Mon D>" rule across the list, and SHALL scroll so the rule sits mid-screen with the live list below it. The bar SHALL then read "Hide past events". The rule SHALL carry "Hide past events" while the past is unfolded; a press on it SHALL fold the past away and keep the live list where it is on screen. The past events SHALL take the filters of the page, and the bar's count SHALL follow them. When the unfolded past goes (the Past tab, or filters that leave no past event), it SHALL fold, and when it comes back the bar SHALL show folded: only a press on the bar unfolds it, with its scroll and its `events-past-unfolded`. For a signed-in member, an unfolded past event they went to SHALL carry "Went", as on Past; which events they went to SHALL be asked for once the past is unfolded, not on every load.

A past event on Live & upcoming, and every event on the Past tab, SHALL be drawn as past: a dashed border, no fill and a greyed picture or cover; its date label is greyed too. The Past tab SHALL start with the same "Today · <Mon D>" rule above its list, with no "Hide past events". While the unfolded past reaches the top of the list (the Today rule is below the sticky head), the Past tab SHALL show as selected without changing the address; scrolling back under Today SHALL select Live & upcoming again. A press on Live & upcoming while the unfolded past shows SHALL scroll the live list up under the head. A press on Past SHALL open the Past tab as before (`when=past`, most recent first, "Show all N past events" at its foot).

#### Scenario: Unfold the recent past

- **GIVEN** today is Dec 8, 4 live and upcoming events and 37 past ones
- **WHEN** the visitor opens `/events/all` and presses "Show the 10 most recent past events"
- **THEN** the 10 most recent past events show above "Today · Dec 8", oldest first, as dashed grey cards
- **AND** the rule is mid-screen with the first live events under it, and the address is unchanged

#### Scenario: Hide from the rule

- **GIVEN** the past unfolded and the visitor scrolled so the live list fills the screen
- **WHEN** they press "Hide past events" on the Today rule
- **THEN** the past events fold away and the live event at the top of the screen stays in place

#### Scenario: The tabs follow the scroll

- **GIVEN** the past unfolded
- **WHEN** the visitor scrolls up until past events reach the top of the list
- **THEN** Past shows as selected and the address still has no `when`
- **AND** pressing Live & upcoming brings the live list up under the head

#### Scenario: The past stays folded after Past

- **GIVEN** the past unfolded on Live & upcoming
- **WHEN** the visitor presses Past, then Live & upcoming
- **THEN** the list starts with the bar, folded, and the page does not scroll to the Today rule

#### Scenario: Few past events

- **GIVEN** 3 past events that match the filters
- **WHEN** the visitor opens the List
- **THEN** the bar reads "Show the 3 past events"

#### Scenario: Past events fail to load

- **GIVEN** the past events route fails
- **WHEN** the visitor opens the List
- **THEN** there is no bar above the list

### Requirement: You're going on the page

For a signed-in member going to at least one live or upcoming event, the List's Live & upcoming tab SHALL show a "You're going" card, led by a black tick, at the top of the side column from 1200px and above the list below 1200px (LAB-3576). It SHALL list up to 3 of those events, soonest first, each row with the date tile (month over day), the event name and its place as on the event's card ("Online" for an online event); a press on a row SHALL open the event. Under them a link SHALL read "See on your profile", or "All N on your profile" when there are more than 3, and lead to the member's own profile (`/members/<uid>`), where their events are listed. On Past the same card SHALL read "You went" and list the past events the member went to, most recent first. The card SHALL follow the member's "Yes, I'm going" and "Not going" made on the page. It SHALL NOT show signed out, with no such event, in Calendar, in Map or in the embed. It SHALL NOT be affected by the filters.

#### Scenario: Going to four events

- **GIVEN** a signed-in member going to 4 upcoming events
- **WHEN** they open `/events/all` on a 1440px screen
- **THEN** the side column starts with "You're going" listing the 3 soonest, and "All 4 on your profile" links to their profile

#### Scenario: Says yes from the page

- **GIVEN** a signed-in member going to no event
- **WHEN** they open an event's drawer and press "Yes, I'm going"
- **THEN** a "You're going" card with that event shows

#### Scenario: You went

- **GIVEN** a signed-in member who went to 2 past events
- **WHEN** they open Past
- **THEN** the card reads "You went" and lists both, most recent first

### Requirement: Who hosts

From 1200px, the List's side column SHALL end with a "Who hosts" card on both tabs (LAB-3576). It SHALL count, for each host, the events that start from one year before today on, past and upcoming, where it is the host or a co-host, and list the top 4 by that count (then by name), each row with the host's logo (a generated mark when there is none), its name and "N events" ("1 event"). A press on a row SHALL set the Host filter to that host alone. Under the rows, "See all contributors" SHALL lead to `/events/contributors`. The card SHALL NOT show when fewer than 2 hosts have 2 or more events in that span (the data check LAB-3571 is still open), below 1200px, in Calendar, in Map or in the embed. It counts every event, not only the filtered ones; it lists organisations only (the event data names no people as hosts).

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

### Requirement: The share banner

While at least one filter is applied (focus area, location, or any rail filter), the page SHALL show a banner under the toolbar and chips, above the view, in List, Calendar and Map (LAB-3576): the job board's filtered-view banner, with "Share these events with their filters." and "The link opens this view: <filters>.", where <filters> are the applied filters' labels joined with " · " (for example "Neurotech · Lisbon"). It SHALL have "Embed", which opens the Embed dialog, and "Copy link", which copies the same link as Share → Copy link, reads "Link copied" with a tick for 2 seconds, and announces it. It SHALL have no close control: it shows only while filters are applied, and goes when they are cleared. The toolbar's Share menu SHALL stay. The embed SHALL have no banner.

#### Scenario: Filter, then share

- **GIVEN** a signed-out visitor on the List
- **WHEN** they press the "Neurotech" pill and the "Lisbon" pill
- **THEN** the banner shows "The link opens this view: Neurotech · Lisbon."
- **AND** "Copy link" copies `<origin>/events/all?focus=FA4&city=Lisbon`, which reopens the same view with both pills on

#### Scenario: Clearing the filters

- **GIVEN** the banner on screen
- **WHEN** the visitor presses "Clear all"
- **THEN** the banner goes
