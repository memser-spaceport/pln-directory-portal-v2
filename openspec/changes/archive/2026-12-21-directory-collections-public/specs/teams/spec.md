## MODIFIED Requirements

### Requirement: Teams collections are for every viewer

The pills, the collection cards, the "All teams N" heading and the collection header SHALL show to every viewer of `/teams`, signed in or not, except on the Following tab. Search SHALL stay under "Teams search sits by the page title": a viewer without `directory.admin.full` SHALL see no search field.

#### Scenario: Viewer without admin access

- **GIVEN** a signed-in viewer without `directory.admin.full`
- **WHEN** they open `/teams`
- **THEN** the pills and collection cards show, and no search field shows
