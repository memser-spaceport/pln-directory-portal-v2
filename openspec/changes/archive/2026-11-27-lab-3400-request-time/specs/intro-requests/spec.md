# Spec Delta

## MODIFIED Requirements

### Requirement: Only an eligible member sees Request an intro

A signed-in member sees a "Request an intro" control on another member's page and on a team page when that member has a current role on a PL Portfolio team, or holds the PL Infra policy `pl_infra_team_pl_internal`. A current role has no end date, or an end date that is still today or later. Every other visitor sees no control. A member sees no control on their own profile, or on a team page for a team they currently belong to. A directory admin who is eligible sees the control too, before Edit. The member page header holds only "Request an intro"; Schedule Meeting sits in the Office Hours section (see `office-hours`). When the member has office hours and the viewer may book them, the header shows no contact button, so the page never shows both. Where a page does not offer booking (the Suggested tab of team candidates), the header shows "Request an intro" even when the member has office hours. A team page always shows "Request an intro" to an eligible member outside the team. The investor drawer and the apply flow do not show the control.

#### Scenario: Portfolio member on another profile

- **GIVEN** a signed-in member with a current role on a team whose community affiliation is PL Portfolio
- **WHEN** they open another member's profile
- **THEN** the profile header shows "Request an intro"

#### Scenario: PL Infra member on a team page

- **GIVEN** a signed-in member with the PL Infra policy and no portfolio role
- **WHEN** they open a team page for a team they do not belong to
- **THEN** the team header shows "Request an intro"

#### Scenario: Not eligible

- **GIVEN** a signed-in member with no current portfolio role and no PL Infra policy
- **WHEN** they open a member page or a team page
- **THEN** the page shows no "Request an intro" control

#### Scenario: Member with office hours

- **GIVEN** an eligible signed-in member
- **WHEN** they open the page of a member who has office hours
- **THEN** the Office Hours section shows Schedule Meeting
- **AND** the profile header shows no contact button
- **AND** the page shows no "Request an intro" control

#### Scenario: Viewer who cannot book office hours

- **GIVEN** an eligible signed-in member without access to book office hours
- **WHEN** they open the page of a member who has office hours
- **THEN** the profile header shows "Request an intro"
- **AND** the page shows no Schedule Meeting

#### Scenario: Own profile

- **GIVEN** an eligible signed-in member
- **WHEN** they open their own profile
- **THEN** the page shows no "Request an intro" control

### Requirement: Request an intro sits on the name's line

"Request an intro", Schedule Meeting and Request time share one glossy primary style: 34px high, padding 6px 10px, a 16px icon (an envelope on "Request an intro", a calendar on Schedule Meeting and Request time) and a 6px gap. At 640px or wider it sits in one row at the top right of the header, on the same line as the name. The row order is Follow (team pages only), "Request an intro", Edit, then Delete (team admins only). Every item centres on the 34px button. The row has no caption under Follow. The facts line (team, role, city) on a member page sits under the name and the actions and spans the full card width, so it runs under the actions to the card's right edge. When it does not fit, it wraps, and a wrapped line never starts or ends on a divider. The city has no extra right padding. Below 640px on a team page, Edit and Delete are icon-only in the card's top-right corner, and Follow then "Request an intro" are full-width buttons under the followers. Below 640px on a member page, Edit sits on the right under the facts and "Request an intro" is a full-width button below it.
