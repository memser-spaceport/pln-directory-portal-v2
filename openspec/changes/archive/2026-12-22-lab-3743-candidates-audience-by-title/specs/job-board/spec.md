# Spec Delta

## ADDED Requirements

### Requirement: Candidate pool access answer

The backend decides who can open the candidate pool. The app SHALL use only `canAccess` from `GET /v1/candidate-pool/access`, and SHALL NOT check the lead mark or the title itself. `leadTeams` in the response holds the teams whose open roles the viewer can filter by, also when the viewer qualifies by title.

#### Scenario: Access without a lead mark

- **GIVEN** a member with no lead mark for whom the backend answers `canAccess` `true`
- **WHEN** the member opens `/jobs/candidates`
- **THEN** the pool shows

### Requirement: Candidates launch modal members

The backend decides the launch audience. It SHALL be the approved members with the lead mark, or a founder or recruiting title, in a current role on a live PL Portfolio team. A Job Aspirant SHALL NOT be in it. A Directory Admin SHALL be in it only with such a role.

#### Scenario: A Directory Admin without such a role

- **GIVEN** a Directory Admin with no role on a PL Portfolio team
- **WHEN** the admin opens a Directory page
- **THEN** the modal does not show
- **AND** the admin can still open `/jobs/candidates`

## MODIFIED Requirements

### Requirement: Candidate pool

A Directory Admin, or an approved member with the lead mark, or a founder or recruiting title, in a current role on a live PL Portfolio team SHALL open the candidate pool at `/jobs/candidates`. A recruiting title contains "recruit", "hiring" or "talent". A Job Aspirant SHALL NOT open the pool, also with the lead mark. A role on a deleted team SHALL NOT open it. A Directory Admin SHALL keep access in each of these cases.

Any other visitor SHALL leave the page without seeing pool data. A signed-out visitor SHALL go to sign-in. An ineligible signed-in member SHALL go to `/jobs`.

The Job Board nav item SHALL be a menu of Jobs and Candidates for a viewer who can open the pool, on desktop and on the mobile bar. Every other viewer SHALL keep a plain Job Board link. A PL Infra member who can open the pool SHALL find Jobs and Candidates in More.

The pool SHALL list eligible Job Aspirants from `GET /v1/candidate-pool`. The default order SHALL be profile completeness, then joined date. The viewer SHALL also sort by newest. The rail SHALL offer search, the viewer's open roles, skills, job search status, and country. It SHALL NOT offer workplace type or relocation. A role filter SHALL match keywords in the profile and CV text. It SHALL NOT show a score.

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

### Requirement: Candidates launch modal audience

The app SHALL show the Candidates launch modal once to a signed-in member whose `candidates_announcement` UI flag is not set and for whom `GET /v1/candidate-pool/announcement` answers `{ "show": true }`. The app SHALL send that request only while the flag is not set. It SHALL never send it, or show the modal, for a signed-out visitor.

#### Scenario: A member in the audience

- **GIVEN** a signed-in member in the launch audience who has not seen the modal
- **WHEN** the member opens a Directory page
- **THEN** the modal "Find candidates for your roles" shows

#### Scenario: Seen on another device

- **GIVEN** a member whose `candidates_announcement` flag is set
- **WHEN** the member opens a Directory page on any device
- **THEN** the modal does not show
- **AND** the app does not ask the announcement endpoint

#### Scenario: Outside the audience

- **GIVEN** a signed-in member for whom the endpoint answers `{ "show": false }`
- **WHEN** the member opens a Directory page
- **THEN** the modal does not show
- **AND** the app does not set the flag

#### Scenario: Signed out

- **GIVEN** a signed-out visitor
- **WHEN** the visitor opens a Directory page
- **THEN** the modal does not show
- **AND** the app does not ask the announcement endpoint
