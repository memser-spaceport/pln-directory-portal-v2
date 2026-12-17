## ADDED Requirements

### Requirement: A menu copy item keeps the menu open

A copy item in a Share menu SHALL show the menu's green tick and "Link copied" for 2 seconds, and the menu SHALL stay open. A refused copy SHALL say "Copy failed" with the link icon, and the menu SHALL stay open.

#### Scenario: Copy link in a Share menu

- **GIVEN** the open Share menu of a news story, a job (Refer) or an owned job row
- **WHEN** the member presses "Copy link"
- **THEN** the item says "Link copied" with a green tick, or "Copy failed" with the link icon, and the menu stays open
- **AND** the share event goes out only when the copy succeeds
