## MODIFIED Requirements

### Requirement: Every event opens the drawer, and a link opens one event

Pressing an event in any view or in Near you SHALL open the event drawer for that event. Opening `/events/all?event=<uid>` SHALL open the page with that event's drawer open and the event marked in the active view: its list card, its calendar card on its own week, or its event pin, with the map zoomed into its city. Closing the drawer SHALL remove `event` from the address. An unknown uid SHALL open the drawer's "no longer available" state. A link to an event pressed while All Events is open, such as a notice about it, SHALL open it too (LAB-3751).

A link to an event that has ended SHALL open Past in List and Map: once past events have loaded, the page SHALL switch to Past with the event's year selected (the year of its first day), with the drawer open on the event and its card marked when the link's filters show it. It SHALL keep the link's view and filters, and write `when=past` and `year` into the address in place, adding no step to Back; it SHALL record no tab or year change. Until past events load, the page SHALL show Live & upcoming, as for any link without `when=past`. A link that already has `when=past` and either no year or the event's year SHALL stay as it is. The page SHALL NOT switch when the visitor has opened or closed an event, or changed the tab, view or filters, before past events came, nor when past events fail to load, nor in Calendar, which opens on the event's week, nor in the embed. Closing the drawer SHALL leave the visitor on Past. Links to live and upcoming events SHALL open as before.

The drawer's previous and next SHALL step through the events the page shows under the current filters, in the List's order (by list day, then start time), whichever view is open (LAB-3361). On Past they SHALL follow Past's order, newest first, narrowed to its year; in Calendar the past events come first, oldest first, then the List's order (LAB-3418). Stepping SHALL replace the event in the open drawer and the `event` in the address, without closing and reopening the drawer. Previous SHALL be disabled on the first event and next on the last. Other pages that open the drawer SHALL show no previous or next.

#### Scenario: A notice pressed on All Events

- **GIVEN** a member on All Events with a notice about event A among their updates
- **WHEN** they press the notice
- **THEN** A's drawer opens on the page they are on

#### Scenario: Next event

- **GIVEN** the List shows events A, B and C in that order
- **WHEN** a visitor opens B and presses next
- **THEN** the drawer shows C and the address has `event=<C's uid>`
- **AND** previous then shows B again

#### Scenario: Link to a past event

- **GIVEN** an event that ended on March 4, 2025, and an upcoming event
- **WHEN** a visitor opens `/events/all?event=<the past event's uid>`
- **THEN** once past events have loaded, Past shows with 2025 selected, the drawer is open on the past event and its card is marked
- **AND** the address has `when=past&year=2025&event=<its uid>`, and Back leaves the page instead of going to Live & upcoming
- **AND** previous and next step through 2025's past events, newest first
- **AND** closing the drawer leaves the visitor on Past, 2025

#### Scenario: Link to one event in Calendar

- **GIVEN** an event on January 12
- **WHEN** a visitor opens `/events/all?view=calendar&event=<its uid>`
- **THEN** the Week view opens on the week of January 12 with that card marked
- **AND** the drawer is open on that event
