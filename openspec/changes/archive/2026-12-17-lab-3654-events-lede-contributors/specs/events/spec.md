## ADDED Requirements

### Requirement: The header says who runs the events

The header's description SHALL read "Meetups, conferences and office hours, run by N teams and N people", with a forward arrow after the last link (LAB-3654). N SHALL be the Event contributors totals that the List's tiles show. "N teams" SHALL open `/events/contributors?tab=teams` and "N people" SHALL open `/events/contributors`. A count of 1 SHALL read "1 team" or "1 person". It SHALL be the same for signed-in and signed-out visitors.

A count of 0 SHALL drop its link, and the arrow SHALL follow the link that is left. When the counts did not load, or both are 0, the description SHALL be "Meetups, conferences and office hours." with no links. The counts SHALL be read on the server with the page's events; the page SHALL wait at most 1 second for them, and a failed or slower read SHALL NOT hold or break the page.

#### Scenario: Both counts

- **GIVEN** 67 teams and 130 people in Event contributors
- **WHEN** a visitor opens `/events/all`, signed in or out
- **THEN** the header reads "Meetups, conferences and office hours, run by 67 teams and 130 people" with the arrow after "130 people"
- **AND** "67 teams" opens `/events/contributors?tab=teams` and "130 people" opens `/events/contributors`

#### Scenario: One of each

- **GIVEN** 1 team and 1 person in Event contributors
- **WHEN** a visitor opens `/events/all`
- **THEN** the header reads "Meetups, conferences and office hours, run by 1 team and 1 person"

#### Scenario: No teams

- **GIVEN** 0 teams and 12 people in Event contributors
- **WHEN** a visitor opens `/events/all`
- **THEN** the header reads "Meetups, conferences and office hours, run by 12 people" with the arrow after "12 people"

#### Scenario: Contributors fail to load

- **GIVEN** `GET /v1/irl/contributors` fails, or has not answered after 1 second
- **WHEN** a visitor opens `/events/all`
- **THEN** the page shows the events
- **AND** the header reads "Meetups, conferences and office hours." with no links

### Requirement: Header contributor link analytics

A press on "N teams" or "N people" in the header SHALL send the PostHog event `events-lede-contributors-clicked` with `tab` set to `teams` or `people`.

#### Scenario: A press on the teams link

- **WHEN** a visitor presses "67 teams" in the header
- **THEN** PostHog gets `events-lede-contributors-clicked` with `tab: 'teams'`

## MODIFIED Requirements

### Requirement: The page header

The page SHALL open with the title "Events" and a description that starts "Meetups, conferences and office hours" (LAB-3654). The title, the description, the toolbar and the pill rows SHALL sit on white, and the events below them on the page's grey (LAB-3576, the prototype's `?head=white`). The page SHALL NOT show "Open PL Events" or another link to the PL events app on any screen size, because the event data will move to LabOS (LAB-3420).

"Submit an event" SHALL NOT be in the header (LAB-3576). It SHALL be the filled primary (blue) button with a plus, in the sticky bars, so it stays on screen while the events scroll: at the end of the toolbar from 1024px, and at the end of the Filters bar below 1024px. It SHALL show for a signed-in member only; a signed-out visitor SHALL NOT see it (any signed-in member can submit an event). With `NEXT_PUBLIC_EVENTS_LOCAL_SUBMIT` on (LAB-3278), it SHALL open `/events/submit` in the same tab, and the header SHALL show "My Submissions" for a signed-in member, on the description's line with a forward arrow, which opens `/events/mine`. With it off, "Submit an event" SHALL lead where the production submit link leads today, in a new tab, and there SHALL be no "My Submissions". The embed SHALL show neither.

#### Scenario: No link to the PL events app

- **WHEN** a visitor opens `/events/all` on a phone or a wider screen
- **THEN** the header's description starts "Meetups, conferences and office hours"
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
