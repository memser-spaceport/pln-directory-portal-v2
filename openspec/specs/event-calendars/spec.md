# event-calendars Specification

## Purpose

TBD - created by archiving change lab-3666-event-calendars. Update Purpose after archive.

## Requirements

### Requirement: Event calendars are behind a flag

Event calendars SHALL show only when the build flag `NEXT_PUBLIC_SHOW_EVENT_CALENDARS` is `true` (LAB-3663). With it off, All Events SHALL look and behave as before: no view header, no Follow, no "Your calendars" card, no "Save as calendar" and no calendar modal, and the page SHALL NOT call the calendars API.

#### Scenario: Flag off

- **GIVEN** a build without `NEXT_PUBLIC_SHOW_EVENT_CALENDARS`
- **WHEN** a signed-in member opens `/events/all?focus=FA3`
- **THEN** the page shows no view header and no "Your calendars" card

### Requirement: A calendar is a named set of filters

A calendar SHALL keep focus areas, cities, hosts and topics, with All Events' rule: any value within one list, every list together. Its number of upcoming events and its next date SHALL be counted in the browser over the live and upcoming events All Events has, with All Events' own filter, so the numbers always equal the page's (case ignored, every co-host counted). The backend does not count. Two calendars' filters SHALL be the same when each list holds the same values, order and case ignored.

#### Scenario: Same count as the page

- **GIVEN** a calendar of Neurotech in Berlin
- **WHEN** its count shows in "Your calendars"
- **THEN** it equals the count `/events/all?focus=FA4&city=Berlin` shows

### Requirement: Calendar addresses

The calendars pages SHALL be `/events/calendars`, `/events/calendars/focus-areas/<slug>` (`digital-human-rights`, `economies-governance`, `ai-robotics`, `neurotech`) and `/events/calendars/<uid>`. Every link to them SHALL come from one module (`services/events/calendar-routes.ts`).

#### Scenario: A focus area's page

- **WHEN** a member presses "Open AI & Robotics's page"
- **THEN** it opens `/events/calendars/focus-areas/ai-robotics`

### Requirement: Follow

A signed-in member SHALL be able to follow a focus area, a city or another member's shared calendar with "Follow" (a bell and plus), which reads "Following" (a grey tick) while they follow it; a second press unfollows. The change SHALL show at once and SHALL be undone, with the toast "Could not update your calendars. Try again.", when the API refuses it. A follow SHALL toast "You're following <name>." A city SHALL count as followed whatever its case, and "Your calendars" SHALL show the spelling the API stored. Signed out, "Follow" SHALL open the sign-in prompt.

#### Scenario: A failed follow

- **GIVEN** the API is down
- **WHEN** a member presses "Follow" on Neurotech
- **THEN** the button reads "Following", then "Follow" again, with the error toast

### Requirement: Create a calendar

The calendar modal SHALL follow the prototype's CreateCalendarModal (events-page-redesign): "Create a calendar", "Pick what it shows.", a required name, an optional description, focus area, city and host pills (the six busiest hosts, then "All N hosts"), topic pills only when it opens with topics, and "Who can see it": Private (the default), Members, Anyone with the link. The footer SHALL say "N upcoming events match" (counted as above) or "Pick at least one filter". "Create calendar" SHALL stay disabled until there is a name and a filter. It SHALL open empty from "Create a calendar", or with the page's focus areas, cities, hosts and topics from "Save as calendar". Created, it SHALL close, toast "You're following <name>." and show in "Your calendars" without a reload. A 400 SHALL show the API's one line in the modal, which stays open; any other failure SHALL show "Could not save the calendar. Try again."

#### Scenario: Name and filter needed

- **GIVEN** the modal opened empty
- **WHEN** the member types a name and picks no filter
- **THEN** "Create calendar" is disabled and the footer says "Pick at least one filter"

### Requirement: Edit and delete a calendar

The owner SHALL be able to edit a calendar in the same modal, titled "Edit calendar" with "Save changes", which SHALL stay disabled until something changed and SHALL send only what changed (an emptied description is cleared). Saved, it SHALL toast "Saved <name>.". The edit modal SHALL have "Delete calendar", which SHALL ask "Delete <name>?" / "People who follow it lose it from their calendars." with Cancel and Delete; Escape SHALL close that question only. Deleted, the calendar SHALL leave "Your calendars", and a toast SHALL say "Deleted <name>.".

#### Scenario: Delete asks first

- **WHEN** the owner presses "Delete calendar"
- **THEN** "Delete <name>?" shows, and Cancel keeps the calendar and the modal

### Requirement: Event calendars analytics

The page SHALL record `events-calendar-created` (`source`: `card`, `header`, `chips` or `calendars-page`; `visibility`; `focus_count`, `city_count`, `host_count`, `topic_count`), `events-calendar-edited` (`visibility` and the counts), `events-calendar-deleted`, `events-calendar-followed` and `events-calendar-unfollowed` (each with `type`: `FOCUS_AREA`, `CITY` or `EVENT_CALENDAR`), and `events-calendar-save-opened` (`from`: `header` or `chips`) for a signed-in member. Presses in "Your calendars" SHALL record `events-side-card-clicked` with `card` = `calendars`. No event SHALL carry a calendar's name or filter values.

#### Scenario: Save opened from the chips

- **WHEN** a signed-in member presses "Save as calendar" beside "Clear all"
- **THEN** `events-calendar-save-opened` is recorded with `from` = `chips`
