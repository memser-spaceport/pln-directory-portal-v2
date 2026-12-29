# Request team edit access

Source: Anuj, 2026-12-28. **There is no Team Lead** (Polina, 2026-12-29). A team has members and **team admins**; a team admin edits the team and its members. Started from `lab-3386-invite` (review band, member cards).

Route: `/prototypes/team-admin-request`

The prototype is the whole team page, laid out as `/teams/[id]`: shell, Back, header with facts and followers, Contact, Members, Focus areas. Production has no Admin tab on a team page, so the prototype has none either.

## Flow

1. **Member** sees every edit control a team admin sees: Edit in the header, Add New, the pencils, Focus areas Edit. Pressing any of them opens a modal: who can edit (the team admins), who approves, **Request edit access**. No field to fill in, and nothing is editable before approval.
2. Sending it closes the modal. A toast says who reviews it. Team admins and Directory admins get an email and a notification; Directory admins also get a Telegram message. All of them are in the "Emails and notifications" view.
3. **Request sent**: the header shows the Badge "Edit access requested". The edit controls still open the modal, which now says who the request waits for.
4. **Team admin or Directory admin**, whoever answers first, sees "Edit access requests" above Members: **Decline** / **Make team admin**. Delete stays Directory-admin only, as in production.
5. **No admin on the team**: only Directory admins review it, and the modal, toast and email say so.
6. After the answer, the person who asked gets an email and a notification, approved or declined.
7. **Make someone admin with no request**: a team admin or a Directory admin presses the pencil on the person's row. Production's "This member is a Team Lead" switch is now **"This member is a Team Admin"**, and Add New has the same change. It is hidden on your own row. If that person had a request waiting, saving the switch answers it.
8. A "Team admin" Badge sits on the row, visible only to people who can edit the team.

## What it changes in production

Production has `teamLead` and no team admin. The flag does several jobs: edit rights (`isTeamLeaderOrAdmin`), the public Team Lead badge, lead emails (suggested candidates, F1) and job access. Removing Team Lead means today's leads become team admins, the public badge goes, and those emails and checks move to team admins.

## Other prototypes

Swept on 2026-12-29: agent, onboarding-checklist, guided-tour, ai-search-page, f1-who-viewed, team-profile, member-profile, profile-simplified, members-impact and job-board say "team admin". The public Team Lead badge is gone from member cards and profiles. `lab-3386-invite` and `lab-3488-team-event-attendance` still say Team lead: they copy today's production gates.

## Open questions

- Do all current team leads become team admins?
- Do the lead emails (suggested candidates, F1) go to every team admin?
- Can the requester withdraw a request?
- Can the last team admin be removed or lose the role?

## Review band

`?viewer=member|pending|approved|team-admin|directory-admin` and `&admin=none`. `&view=messages` opens the emails, notifications and Telegram message. Changing the viewer resets the member list.

Mock data only: no API, notifications, events or auth.
