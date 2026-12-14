## ADDED Requirements

### Requirement: Role facts on the card and detail pane

The role row and the job detail pane SHALL show only the facts the source stated (LAB-3515). The row meta SHALL read seniority, category, location, then pay. The pane meta SHALL read seniority, category, location, work mode, pay, then the equity note. A missing part SHALL leave no empty separator. A seniority of "Unknown", or no seniority, SHALL show nothing. Pay SHALL show the range with currency and period in compact form (`formatPay` in `utils/jobs.utils.ts`), and one amount when min equals max. The posting-age time label SHALL use the posted date, else the first-detected date, and SHALL not show when the role has neither. This rule SHALL not replace the "Applied" and "Saved" time labels, which keep their own dates.

#### Scenario: Role with pay

- **GIVEN** a role with pay 180000 to 220000 USD per year
- **WHEN** the board lists the role
- **THEN** the row meta ends with "$180K – $220K / year" after the location

#### Scenario: Currency without its own symbol

- **GIVEN** a role with pay 120000 to 150000 CHF per year
- **THEN** the pay reads "CHF 120K – 150K / year"

#### Scenario: Role without pay or seniority

- **GIVEN** a role with no pay and seniority "Unknown"
- **WHEN** the board lists the role or the pane opens it
- **THEN** the meta shows no pay part, no seniority and no empty separator

#### Scenario: Role without a posted date

- **GIVEN** a role with no posted date and a first-detected date
- **THEN** the time label uses the first-detected date
- **AND** a role with neither date shows no time label
