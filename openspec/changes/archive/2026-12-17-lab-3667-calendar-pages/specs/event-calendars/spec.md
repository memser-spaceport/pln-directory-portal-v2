## ADDED Requirements

### Requirement: Calendars pages are behind the flag

With `NEXT_PUBLIC_SHOW_EVENT_CALENDARS` off, `/events/calendars`, `/events/calendars/focus-areas/<slug>` and `/events/calendars/<uid>` SHALL answer not found, and their metadata SHALL be the site's default.

#### Scenario: Flag off

- **GIVEN** a build without the flag
- **WHEN** anyone opens `/events/calendars/focus-areas/neurotech`
- **THEN** the page is not found

### Requirement: The Calendars page

`/events/calendars` SHALL follow the prototype's BrowseFollows (events-page-redesign) without its lede and Curated: "Back" to All Events, the title "Calendars", then "Your calendars", "Focus areas" and "Cities". Signed out, the page SHALL show the same sections, and Follow and "Create a calendar" SHALL open the sign-in prompt.

#### Scenario: Signed out

- **GIVEN** a signed-out visitor
- **WHEN** they press "Follow" on Neurotech
- **THEN** the sign-in prompt opens and nothing is followed

### Requirement: Your calendars on the Calendars page

"Your calendars" SHALL always show, with a count badge of every created and followed item and "Create a calendar", which opens the calendar modal empty. It SHALL list the member's created calendars (with "Private", "Members" or "Anyone with the link", a lock for Private, and the upcoming count), then followed shared calendars, focus areas and cities, each with "Following". With none it SHALL say "Nothing here yet. Follow a focus area or a city below, or create your own from any mix of focus areas, cities and hosts."

#### Scenario: Nothing yet

- **GIVEN** a member with no created or followed calendars
- **WHEN** they open the Calendars page
- **THEN** "Your calendars" shows the empty text and "Create a calendar"

### Requirement: Focus areas on the Calendars page

"Focus areas" SHALL show the four focus areas as cover cards: the area's cover, name, description, "N upcoming · next <Mon D>" (or "Nothing upcoming yet") and Follow / Following. A press on the card SHALL open the focus area's page. Counts and dates SHALL be All Events' own filter over the same live and upcoming events.

#### Scenario: A focus area's count

- **WHEN** the Calendars page shows AI & Robotics
- **THEN** its count equals what `/events/all?focus=FA3` lists

### Requirement: Cities on the Calendars page

"Cities" SHALL list every city with live or upcoming in-person events, busiest first, then the soonest, then by name, each with its tile, count and Follow / Following. The member's profile city SHALL lead, its meta starting "Near you · ". A press SHALL open `/events/all?city=<city>`.

#### Scenario: Near you first

- **GIVEN** a member whose profile city is Paris
- **WHEN** they open the Calendars page
- **THEN** Paris is the first city, marked "Near you · "

### Requirement: A calendar's page

A focus area's page and a custom calendar's page SHALL follow the prototype's calendar page: the site's nav, "All events", a header card (cover, kicker, title, description, the filter summary for a custom calendar, "N live & upcoming · next <Mon D>", actions), then "Live & upcoming | Past" with counts and All Events' List of the events the calendar matches. An event SHALL open the event drawer. There SHALL be no filter rail, pill rows, side cards or contributors.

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

The kicker SHALL be "Focus area"; "Your calendar · <Private|Members|Anyone with the link>" for the owner, with a lock for Private; or "Shared calendar", plus " · by <owner>" when the API names one. A focus area and another member's shared calendar SHALL have Follow. The owner SHALL have Edit (the calendar modal) and Delete, which asks "Delete <name>?" first, then toasts "Deleted <name>." and opens the Calendars page.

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

A custom calendar's title, description and share cards SHALL name and describe it only when it is open to anyone with the link, for every viewer; a Private or Members calendar SHALL be "Calendar | Events | Protocol Labs Directory". Custom calendar pages SHALL be noindex. A focus area's page SHALL be "<area> | Events | Protocol Labs Directory" with its description, indexed like All Events.

#### Scenario: The owner shares a Members calendar

- **WHEN** a link preview of the owner's Members calendar is made
- **THEN** it does not carry the calendar's name or description

### Requirement: Share a calendar

A calendar's page SHALL have All Events' Share menu at every width, saying "Opens the <title> page." "Copy link" SHALL copy the page's address. "Embed on a website" SHALL open the Embed dialog for the List with the calendar's focus areas, cities, hosts and topics, as All Events' embed writes them, and Past when that tab is on.

The embed's title and scope line SHALL name the calendar only when its metadata may (a focus area, or a calendar open to anyone with the link); for a Private or Members calendar they SHALL list its filters as All Events' embed does.

#### Scenario: Embed a custom calendar

- **GIVEN** a calendar of AI & Robotics in Lisbon hosted by PL Venture
- **WHEN** its owner opens "Embed on a website"
- **THEN** the code's link is `/events/embed?focus=FA3&city=Lisbon&host=PL+Venture`

### Requirement: Calendar pages analytics

The pages SHALL record `events-calendars-page-viewed` (`signed_in`), `events-calendar-viewed` (`type`: `focus` or `custom`; `signed_in`; `visibility`; `is_owner`), `events-calendar-link-copied` (`type`) and `events-calendar-embed-opened` (`type` and the four filter counts). `events-calendar-followed` and `events-calendar-unfollowed` SHALL carry `source`: `all-events`, `calendars-page` or `calendar-page`. No event SHALL carry a name or a filter value.

#### Scenario: Follow from the Calendars page

- **WHEN** a member follows Neurotech on the Calendars page
- **THEN** `events-calendar-followed` is recorded with `type` = `FOCUS_AREA` and `source` = `calendars-page`
