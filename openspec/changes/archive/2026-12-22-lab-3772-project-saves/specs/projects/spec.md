# Spec Delta

## ADDED Requirements

### Requirement: Project saves show at once

After a project save (the edit form, the description or the README), the first load of the project page and of the edit form SHALL show the saved values, for the member who saved and for other visitors. The save SHALL expire the cached project before the page moves on. A cache that cannot be cleared SHALL NOT show the save as failed (LAB-3772).

#### Scenario: Update Project

- **GIVEN** a member on a project's edit form
- **WHEN** they change the tagline and press "Update Project"
- **THEN** the project page opens with the new tagline, and the edit form shows it when they open it again

#### Scenario: README save

- **GIVEN** a member on the page of a project with no README
- **WHEN** they save a README
- **THEN** the first reload of the page shows it, for them and for other visitors

### Requirement: Description and README saves keep the other fields

A description or README save on the project page SHALL change only that field. Every other field SHALL stay as it is in the API at the time of the save, not as the page loaded it. When the save fails, or the latest project cannot be read, nothing SHALL be written and the page SHALL show an error (LAB-3772).

#### Scenario: Another tab saved first

- **GIVEN** a project page open in tab A
- **WHEN** the tagline is changed and saved in tab B, and then the README is saved in tab A
- **THEN** the project has the new tagline and the new README

#### Scenario: Two saves with no reload

- **GIVEN** a member on a project page
- **WHEN** they save the description and then the README, with no reload between
- **THEN** both new texts stay

### Requirement: Project with a null list

A project whose KPIs, links, tags, contributing teams or contributors are null or missing SHALL open on the project page and in the edit form, and SHALL look the same as with an empty list (LAB-3773).

#### Scenario: No KPIs saved

- **GIVEN** a project whose KPIs are null in the API
- **WHEN** a visitor opens its page
- **THEN** the page shows the project without a KPIs section
