# profiles

## MODIFIED Requirements

### Requirement: A member sees who can see the sections that are not obvious

On their own profile, four sections SHALL carry a badge right after the section title that says who can see them. The badge is the grey uppercase pill the job board uses for "Only visible to you". Hovering, focusing or tapping the badge SHALL show a short explanation. Other sections SHALL carry no badge, as their audience is clear from context. No badge SHALL render on anyone else's profile, or while the page still shows the public record before the viewer's own fetch lands.

| Section                                                          | Badge                                                 |
| ---------------------------------------------------------------- | ----------------------------------------------------- |
| Profile details (photo, name, teams, role, skills, bio), by name | Public; the explanation says location is members only |
| Investor Profile                                                 | Shared on intro                                       |
| Job search status                                                | Only visible to you                                   |
| CV                                                               | Shared when you apply                                 |

For a Job Aspirant whom the Candidates page lists, the Job search status and CV badges SHALL read "Shown on Candidates" instead, because founders and hiring leads see both there (LAB-3776). The page lists a member who has the `job_aspirant` policy, is not rejected, and whose job search status is not "Not looking". Their explanations SHALL be:

- Job search status: "Founders and hiring leads of PL network teams see this on the Candidates page."
- CV: "Founders and hiring leads can open it on the Candidates page. The teams you apply to can open it too."

For every other member the CV explanation SHALL be "Hidden on your profile from other members. The teams you apply to can open it.": applying lets the leads of that team open the stored CV, and a team with an ATS gets a link to it. No text SHALL say that the CV isn't sent with an application.

The Public badge SHALL match what a logged-out visitor gets: the member record they receive has the photo, name, teams, role, skills and bio, and no location.

#### Scenario: Member opens their own profile

- **GIVEN** a signed-in investor with a CV
- **WHEN** they open their own profile
- **THEN** "Public" sits next to their name, Investor Details shows "Shared on intro", Job search status shows "Only visible to you" next to its title, Your CV shows "Shared when you apply", and no other section has a badge

#### Scenario: Listed Job Aspirant opens their own profile

- **GIVEN** a Job Aspirant who is not rejected and is "Actively looking"
- **WHEN** they open their own profile
- **THEN** Job search status and Your CV both show "Shown on Candidates"

#### Scenario: Job Aspirant turns their search off

- **GIVEN** a Job Aspirant on their own profile
- **WHEN** they choose "Not looking"
- **THEN** Job search status shows "Only visible to you" and Your CV shows "Shared when you apply"

#### Scenario: Member opens someone else's profile

- **WHEN** a signed-in member opens another member's profile
- **THEN** no visibility badge is shown

## ADDED Requirements

### Requirement: The job board and the CV upload say the same about a listed Job Aspirant

Wherever the job search status or the CV upload carries a visibility text outside the member profile badges, the text SHALL follow the same rule (LAB-3776).

- The pill beside the job search status in the job board's profile step SHALL read "Shown on Candidates" for a listed Job Aspirant, and "Only visible to you" for everyone else.
- In the job board sign-up (the dialog and the "Your details" step), the pill SHALL read "Shown on Candidates" while no PL team is claimed, because that sign-up creates a listed Job Aspirant. With "I work at a PL network startup" ticked it SHALL read "Only visible to you".
- The line under every CV drop area SHALL read "We read the file to fill in your experience." followed by the CV explanation above for a listed Job Aspirant on their own profile, and by "The teams you apply to can open it." for everyone else.

#### Scenario: Job Aspirant uploads a CV

- **GIVEN** a listed Job Aspirant with no CV
- **WHEN** the CV drop area shows, on their profile or in the job board's profile step
- **THEN** the line under it says that founders and hiring leads can open the file on the Candidates page

#### Scenario: Visitor signs up on the job board

- **WHEN** a visitor opens the job board sign-up
- **THEN** the pill beside Job search status reads "Shown on Candidates"
- **AND** ticking "I work at a PL network startup" changes it to "Only visible to you"
