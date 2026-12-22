# Delta: profiles

## ADDED Requirements

### Requirement: The line under the job search status question says what the status does

Under the job search status question, on the member's own profile, in the job board's profile step and in its sign-up, one line SHALL say what the answer is used for (LAB-3776). It SHALL make no promise about the member's current team, because the Candidates page has no such check.

- For a Job Aspirant (the `job_aspirant` policy), whatever their status: "Used to decide whether to show your profile to founders and hiring leads on the Candidates page."
- For everyone else: "Used to decide whether we suggest you to hiring teams by email." The Candidates page never lists them, but the weekly suggested-candidates email to team leads can name them, and leaves out members who are "Not looking".
- In the sign-up, the first line SHALL show while no PL team is claimed, and the second with "I work at a PL network startup" ticked.

#### Scenario: Job Aspirant picks "Not looking"

- **GIVEN** a Job Aspirant on their own profile
- **WHEN** they choose "Not looking"
- **THEN** the line still says that the answer decides whether the Candidates page shows their profile

#### Scenario: Another member reads the line

- **GIVEN** a member without the `job_aspirant` policy
- **THEN** the line says that the answer decides whether they are suggested to hiring teams by email
