## MODIFIED Requirements

### Requirement: Members collections are for every viewer

The pills, the collection cards, the "All members N" heading and the collection header SHALL show to every viewer of `/members`, signed in or not. Search SHALL stay under "Search sits by the page title": a viewer without `directory.admin.full` SHALL see no search field.

#### Scenario: Viewer without admin access

- **GIVEN** a signed-in viewer without `directory.admin.full`
- **WHEN** they open `/members`
- **THEN** the pills and collection cards show, and no search field shows
