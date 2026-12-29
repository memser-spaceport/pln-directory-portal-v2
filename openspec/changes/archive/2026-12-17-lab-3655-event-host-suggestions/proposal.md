## Why

On Submit Event and Edit Event, a host or co-host is a name typed by hand. The backend links a host name to a directory member or team only when it equals that name exactly (LAB-3637, read time; LAB-3638, on save), so a typo or a different spelling leaves the host as plain text. Roma's bug: the form gives no help to type the directory name.

Linear: [LAB-3655](https://linear.app/protocollabs/issue/LAB-3655) (FE part). Backend: `GET /v1/irl/events/hosts?query=` on the backend branch `lab-3655` (contract `PLEventHostSuggestionSchema`).

## What Changes

- While the visitor types a host or co-host name (2 characters or more, after a 300 ms pause), the form suggests up to 8 directory members and teams whose name holds the text, in the order the API gives.
- Each suggestion shows a 24px picture (a member's photo round, a team's logo as a square with 4px corners, a generated mark when there is none), the name, and a grey line: the member's team, "Member" when they have none, or "Team".
- Picking a suggestion only puts its directory name in that row's name field. The email stays as it is. Nothing else is stored; the backend links the name on save.
- Names already in the form's other host rows are not suggested (compared trimmed, in any case).
- Free text stays allowed: the visitor may type any name and send it without picking. No list shows while the lookup loads the first time, finds nothing or fails, and the form never waits for it.
- The list works as the venue suggestions do: arrows or the pointer move the one highlight, Enter picks the highlighted name, Escape, leaving the field or a press outside closes it, and a press on a suggestion keeps the focus in the field.

Out of scope:

- The host and co-host emails (never filled: member emails are private).
- What a host is: hosts stay free-text names; no uid is sent.
- Validation and its messages: unchanged.
- The All Events lede (LAB-3654) and any backend work.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `events`: the submit and edit forms suggest directory members and teams for host and co-host names.

## Impact

- Services: `services/events/event-submission.service.ts` (`searchHosts`), `event-submission.types.ts` (`HostSuggestion`), `constants.ts` (`EVENT_HOSTS`), `hooks/useEventSubmission.ts` (`useHostSuggestions`).
- Components: new `components/page/events/event-form/HostNameField.tsx` and its SCSS module (reuses the venue list's `.list` and `.option` rules), `HostSection.tsx`; `components/form/FormField/FormField.tsx` declares the combobox props it already passes through.
- API: one new read, signed in only. No analytics event.
