# Spec Delta

## ADDED Requirements

### Requirement: Candidate pool CV filter

The rail SHALL have a "CV" section with the options "Has CV" and "No CV", on desktop and in the mobile filter sheet. "Has CV" SHALL keep the people who have a stored CV, and "No CV" the people who do not. With both options picked, or neither, the filter SHALL keep everybody. It SHALL combine with search, the other filters and the sort.

Each option SHALL show how many people in the whole pool it covers, as the other sections do. The `cv` query field SHALL hold the picked options (`yes`, `no`, or both), so a reload or a shared link keeps them. Each picked option SHALL show as an applied filter that removes it, and Clear all SHALL clear them. The number of candidates in the heading, the list and the empty state SHALL follow the filter.

#### Scenario: Only people with a CV

- **GIVEN** an eligible viewer on `/jobs/candidates`
- **WHEN** the viewer picks "Has CV"
- **THEN** the list and its count show only the people who have a CV
- **AND** the address has `cv=yes`
- **AND** the applied filters show "Has CV"

#### Scenario: Both options

- **WHEN** the viewer picks "Has CV" and "No CV"
- **THEN** the list shows everybody the other filters keep

#### Scenario: Nobody matches

- **GIVEN** a search that only people with a CV match
- **WHEN** the viewer picks "No CV"
- **THEN** the page says "No candidates found" and offers to clear the filters

## MODIFIED Requirements

### Requirement: Candidate pool

A Directory Admin, or an approved member with the lead mark, or a founder or recruiting title, in a current role on a live PL Portfolio team SHALL open the candidate pool at `/jobs/candidates`. A recruiting title contains "recruit", "hiring" or "talent". A Job Aspirant SHALL NOT open the pool, also with the lead mark. A role on a deleted team SHALL NOT open it. A Directory Admin SHALL keep access in each of these cases.

Any other visitor SHALL leave the page without seeing pool data. A signed-out visitor SHALL go to sign-in. An ineligible signed-in member SHALL go to `/jobs`.

The Job Board nav item SHALL be a menu of Jobs and Candidates for a viewer who can open the pool, on desktop and on the mobile bar. Every other viewer SHALL keep a plain Job Board link. A PL Infra member who can open the pool SHALL find Jobs and Candidates in More.

The pool SHALL list eligible Job Aspirants from `GET /v1/candidate-pool`. The default order SHALL be profile completeness, then joined date. The viewer SHALL also sort by newest. The rail SHALL offer search, the viewer's open roles, skills, job search status, CV, and country. It SHALL NOT offer workplace type or relocation. A role filter SHALL match keywords in the profile and CV text. It SHALL NOT show a score.

Each row SHALL show the photo, name, job search status, role, company, years, location, up to three skills, joined date, CV or "No CV", and Reach out. The row SHALL NOT show what the person is looking for. An empty pool SHALL say "No candidates yet". A filter that matches nobody SHALL say "No candidates found" and offer to clear the filters.

CV SHALL open the stored file for people who have one, and SHALL step through those people. Reach out SHALL send one message, of 1 to 1000 characters, and SHALL confirm with a toast. Opening a person SHALL show their member profile, job search status, and CV in place, and SHALL step through the current list. That profile SHALL NOT show Request an intro.

The announcement email link SHALL be `/jobs/candidates?utm_source=job_candidates_announcement_email&utm_medium=email`. The launch modal link SHALL be `/jobs/candidates?utm_source=job_candidates_announcement_modal&utm_medium=modal`. Optional `utm_campaign`, `utm_term`, and `utm_content` MAY also appear on those links.

Every landing on `/jobs/candidates` SHALL send `job-candidates-pool-landed` once, with `outcome` `allowed`, `sign_in_required`, or `access_denied`, plus `source` and the landing UTM values (`utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`; each `null` when absent). `source` SHALL be `email` when `utm_source` is `job_candidates_announcement_email` or `utm_medium` is `email`, `modal` when `utm_source` is `job_candidates_announcement_modal` or `utm_medium` is `modal`, and `organic` otherwise. A signed-out visitor SHALL send `sign_in_required` before the sign-in gate. A signed-in member who cannot open the pool SHALL send `access_denied` before the app sends them to `/jobs`. An eligible viewer SHALL send `allowed` when the pool shows.

`job-candidates-pool-viewed` SHALL carry `candidate_count`, `source`, and the same landing UTM values. After that view is recorded, the page SHALL remove the UTM params from the URL and SHALL keep the other query fields. A later view in the same visit SHALL then count as `organic`. Sign-in SHALL keep the UTM params on the return URL, so the arrival after sign-in still carries the landing source.

#### Scenario: An eligible lead opens the pool

- **GIVEN** a current PL Portfolio team lead
- **WHEN** the lead opens `/jobs/candidates`
- **THEN** the page lists eligible Job Aspirants
- **AND** the Job Board menu shows Jobs and Candidates

#### Scenario: A recruiter without the lead mark opens the pool

- **GIVEN** a member with the title "Head of Talent" on a live PL Portfolio team, who is not a team lead and not a Job Aspirant
- **WHEN** the member opens `/jobs/candidates`
- **THEN** the page lists eligible Job Aspirants
- **AND** the rail offers the open roles of that team
- **AND** the Job Board menu shows Jobs and Candidates

#### Scenario: A lead who cannot open the pool

- **GIVEN** a team lead of a PL Portfolio team who is a Job Aspirant, or whose only PL Portfolio team is deleted, and who is not a Directory Admin
- **WHEN** the member opens `/jobs/candidates`
- **THEN** the app sends the member to `/jobs`
- **AND** the Job Board nav item is a plain link

#### Scenario: A Directory Admin who is a Job Aspirant

- **GIVEN** a Directory Admin who is a Job Aspirant
- **WHEN** the admin opens `/jobs/candidates`
- **THEN** the page lists eligible Job Aspirants

#### Scenario: A member who cannot open the pool

- **GIVEN** a signed-in member for whom the backend answers `canAccess` `false`
- **WHEN** the member opens `/jobs/candidates`
- **THEN** the app sends the member to `/jobs`
- **AND** the page does not render pool rows

#### Scenario: Arrival from the announcement email

- **GIVEN** a current PL Portfolio team lead
- **WHEN** the lead opens `/jobs/candidates?utm_source=job_candidates_announcement_email&utm_medium=email`
- **THEN** `job-candidates-pool-landed` is sent with `outcome` `allowed` and `source` `email`
- **AND** `job-candidates-pool-viewed` carries `source` `email`, `utm_source` `job_candidates_announcement_email`, and `utm_medium` `email`
- **AND** the address no longer has those UTM params

#### Scenario: A signed-out visitor arrives from the announcement email

- **GIVEN** a signed-out visitor
- **WHEN** the visitor opens `/jobs/candidates?utm_source=job_candidates_announcement_email&utm_medium=email`
- **THEN** `job-candidates-pool-landed` is sent with `outcome` `sign_in_required` and `source` `email`
- **AND** the sign-in return URL still has those UTM params

#### Scenario: A later view in the same visit

- **GIVEN** an eligible lead who already opened the pool from the announcement email
- **WHEN** the lead opens `/jobs/candidates` again in the same visit
- **THEN** `job-candidates-pool-viewed` carries `source` `organic` and `null` UTM values
