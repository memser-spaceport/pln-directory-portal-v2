## MODIFIED Requirements

### Requirement: Default order by team priority

The sort dropdown (toolbar from 1024px, mobile Filters bar below) SHALL offer Default, A-Z (Ascending) and Z-A (Descending), in that order. With no `sort` param (or `sort=Name,default`) the list SHALL be in Default order and Default SHALL show as selected. Default orders members by the priority of their main team (lower first; no main team or no priority last), then by how much of the profile is filled (higher first), then by uid; the API owns that order. Every `/v1/members-search` list request (the first page, later pages and the collection card previews) SHALL send `sort=priority:asc` in that case, and the URL's `Field,dir` lowercased as `field:dir` otherwise (`Name,asc|desc` → `name:asc|desc`), so a card's first members are the ones "See all" shows first. The server page and the browser SHALL build the sort the same way. Choosing Default SHALL remove the `sort` param; choosing A-Z or Z-A SHALL set `Name,asc` or `Name,desc`. The stats request SHALL NOT send `sort`. `sort` SHALL not count as a filter, and Reset SHALL not change because of it. With a search term the API keeps the order search had before LAB-3573.

The Impact order (`sort=impact:desc`, LAB-3573) was withdrawn after stakeholder feedback: the list no longer offers or requests it.

#### Scenario: Default order

- **GIVEN** a viewer opens `/members` with no `sort` param
- **WHEN** the list loads
- **THEN** the dropdown shows Default and the list request carries `sort=priority:asc`

#### Scenario: Back to Default

- **GIVEN** the URL has `sort=Name,desc`
- **WHEN** the viewer chooses Default
- **THEN** the `sort` param is removed and the list returns to Default order
