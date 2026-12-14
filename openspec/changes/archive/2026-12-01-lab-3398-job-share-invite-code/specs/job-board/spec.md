## ADDED Requirements

### Requirement: Share links carry the sharer's invite code

The share items on a role row (Share on LinkedIn, Share on X and Copy link, in the row menu and in a lead's ⋯ Share submenu) SHALL add the signed-in sharer's LAB-3396 invite code as `ref=<code>` after the existing UTM fields (LAB-3398). LinkedIn and X SHALL share `/jobs/openings/<uid>?utm_source=job_refer_share&utm_medium=<linkedin|x>&ref=<code>`. Copy link SHALL copy `/jobs?job=<uid>&utm_source=job_refer_share&utm_medium=copy_link&ref=<code>`. The menu SHALL read the code from `GET /v1/members/me/invite-link` only after it opens. While that first read runs, the three share items SHALL be disabled. A signed-out sharer SHALL cause no invite request, and the links SHALL stay without `ref`. After a failed read, the items SHALL be enabled and the links SHALL stay without `ref`. The menu text and the Refer flow SHALL not change. The change SHALL add no analytics events. The job pages SHALL ignore `ref`; sign-up credit belongs to LAB-3396.

#### Scenario: Signed-in sharer with a code

- **GIVEN** a signed-in member whose invite code is `C`
- **WHEN** they press Copy link on role `R`
- **THEN** the clipboard gets `<site>/jobs?job=R&utm_source=job_refer_share&utm_medium=copy_link&ref=C`

#### Scenario: Fast press while the code loads

- **GIVEN** a signed-in member opens the share menu for the first time
- **WHEN** they press an item before the code read ends
- **THEN** the item is disabled, and nothing is shared or copied

#### Scenario: Signed-out sharer

- **WHEN** a signed-out visitor shares role `R` on LinkedIn
- **THEN** the app makes no invite request, and the shared link is `/jobs/openings/R?utm_source=job_refer_share&utm_medium=linkedin`

#### Scenario: The code read fails

- **WHEN** the invite link request fails
- **THEN** the share items are enabled, and the links have no `ref`
