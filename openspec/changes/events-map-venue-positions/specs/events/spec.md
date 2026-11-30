# Spec Delta

## MODIFIED Requirements

### Requirement: The Map view

When a Maps key is configured, the Map view SHALL show a street map. Zoomed out (below zoom 9), it SHALL show one pin per city that has matching in-person or hybrid events, labelled with the city's count; pressing a city pin SHALL zoom the map into that city (LAB-3353). From zoom 9 in, every matching in-person or hybrid event SHALL have its own round pin with its picture (or the event placeholder), and a city's event pins SHALL sit around the city's point without covering one another. Pressing an event pin SHALL open its drawer. An event pin SHALL have a green ring when the viewer is going and a brand ring when it is the linked or opened event, drawn on top. "Show all" SHALL fit every city. The map SHALL zoom with the mouse wheel or trackpad, the + and − buttons, and, on wider screens, a slider. The page SHALL NOT scroll while the pointer is over the map. A city pin SHALL sit on the venue of the first of its events, in the view's order, that has a venue position, and on the city's known position only when none of them has one (LAB-3446). An in-person or hybrid event with no city SHALL have a pin on its own venue. A venue or city position at latitude 0 and longitude 0 SHALL count as no position. Online events SHALL be listed under the map, and so SHALL in-person events with neither a city position nor a venue position ("Not on the map"), so no matching event is missing from the view; each row SHALL show up to 3 faces and "N going" like a Week card. A city pin holding an event the viewer is going to SHALL be marked. If the map can't load, it SHALL say so and offer "Try again"; the lists under it still show. Without a Maps key, the view switch SHALL NOT offer Map.

#### Scenario: City pin with several events

- **GIVEN** 3 matching events in Dubai, and the map zoomed out
- **WHEN** the visitor presses the Dubai pin
- **THEN** the map zooms into Dubai, and the 3 events show as 3 picture pins around it
- **AND** pressing one opens its drawer

#### Scenario: Link to one event in Map

- **GIVEN** 3 matching events in Dubai, one of them event A
- **WHEN** a visitor opens `/events/all?view=map&event=<A's uid>`
- **THEN** the map is zoomed into Dubai on its 3 event pins, with A's pin in the brand ring
- **AND** the drawer is open on A

#### Scenario: City with no known position

- **GIVEN** a matching in-person event with no venue position, in a city the locations list has no position for
- **WHEN** the visitor opens the Map view
- **THEN** the event is listed under the map in "Not on the map"

#### Scenario: A city whose stored position is wrong

- **GIVEN** the city "San Francisco" stored with a position in East Asia, and a matching event there with a venue in San Francisco
- **WHEN** the visitor opens the Map view
- **THEN** the San Francisco pin sits on that venue, in California

#### Scenario: A city with no position and an event with a venue

- **GIVEN** a matching event in "Abu Dhabi", which the locations list has no position for, with a venue in Abu Dhabi
- **WHEN** the visitor opens the Map view
- **THEN** the Abu Dhabi pin sits on that venue and "Not on the map" does not list the event

#### Scenario: A venue at 0,0

- **GIVEN** a matching in-person event in "London", which has no position, whose venue is latitude 0 and longitude 0
- **WHEN** the visitor opens the Map view
- **THEN** no pin is placed at 0,0 and the event is listed under the map in "Not on the map"

#### Scenario: No Maps key

- **GIVEN** the build has no Maps key
- **WHEN** a visitor opens `/events/all`
- **THEN** the view switch shows List and Calendar only
- **AND** `?view=map` opens the List view
