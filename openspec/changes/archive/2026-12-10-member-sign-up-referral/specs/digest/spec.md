## MODIFIED Requirements

### Requirement: Copy link with the reader's invite code

For a signed-in reader with a code, the page SHALL show "Copy link" beside the dateline (LAB-3398 R1). It SHALL read the reader's code from `GET /v1/members/me/invite-link`. It SHALL copy `<site>/digest?issue=<issue id>&ref=<invite code>` with no other parameters, hash, token, or reader state (R13). The button SHALL show "Copied" for 2 seconds after success (R12). If the clipboard write fails, the page SHALL show a selected read-only link (R14). The page SHALL send no new events. The route `/digest` SHALL ignore `ref` in the issue it shows (R11). It SHALL keep a valid `ref` as link type `digest` for the next sign-up.
