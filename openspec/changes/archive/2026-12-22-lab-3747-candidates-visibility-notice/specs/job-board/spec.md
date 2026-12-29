# Spec Delta

## ADDED Requirements

### Requirement: Candidates visibility notice in the profile step

The profile step of the job board (step 2 of the apply flow, and the profile drawer the board's banner opens) SHALL show the notice "Founders can find you on Candidates" to a Job Aspirant whom the Candidates page lists. It SHALL stand under the step intro and above the first section, with the same structure at every width.

The page lists a member who has the `job_aspirant` policy, is not rejected, and whose job search status is not "Not looking". A Job Aspirant awaiting approval is listed. Everybody else SHALL see the profile step without the notice.

#### Scenario: Job Aspirant awaiting approval

- **GIVEN** a Job Aspirant whose account is not approved yet
- **WHEN** the profile step opens
- **THEN** the notice is the first card, above the profile header card

#### Scenario: Not a Job Aspirant

- **GIVEN** a member without the `job_aspirant` policy
- **WHEN** the profile step opens
- **THEN** the notice does not show

#### Scenario: Not listed

- **GIVEN** a Job Aspirant who is rejected, or whose job search status is "Not looking"
- **WHEN** the profile step opens
- **THEN** the notice does not show

### Requirement: Candidates visibility notice content

The notice SHALL say that eligible founders and hiring leads of PL network teams browse job seekers on the Candidates page and reach out directly. Under it, the notice SHALL preview the member's own row from their saved profile: photo or first letter, name, role and location, up to three skills with a count of the rest, and "CV" or "No CV". Nothing in the preview SHALL be clickable.

One line SHALL name what is missing: the CV, the skills, or both. With both present, the line SHALL NOT show. While the stored CV is not known, the notice SHALL say nothing about a CV. The notice SHALL NOT mention an AI summary, and SHALL NOT offer an opt-out link.

#### Scenario: No CV and no skills

- **GIVEN** a listed Job Aspirant with no stored CV and no skills
- **THEN** the preview shows "No CV"
- **AND** the line reads "Add your CV and skills below: founders filter by skills and read your CV."

#### Scenario: Only the CV is missing

- **THEN** the line reads "Add your CV below: founders can read it from your row."

#### Scenario: Only skills are missing

- **THEN** the line reads "Add your skills below: founders filter by skills."

#### Scenario: Nothing is missing

- **GIVEN** a listed Job Aspirant with a stored CV and skills
- **THEN** the preview shows "CV" and the notice has no line under it
