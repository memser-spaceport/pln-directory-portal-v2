# LAB-3488 / LAB-3511 / LAB-3512 Team event attendance and submit (prototype)

Route: `/prototypes/lab-3488-team-event-attendance`. Goal LAB-3173. Mock data only. No API, events, auth or real people.

## Flows

- LAB-3488: for team leads and LabOS admins, the team Events header has two separate doors. "Submit event" opens the submit form for a new event. "Add event" puts an existing event on the team profile.
- LAB-3511: Add event opens the Add event picker (production's own-profile picker). A pick opens "Who from Kestrel Labs is going?". The checklist adds and removes in one step: a checked box is going. "Manage attendance" in an upcoming card's ⋯ menu opens the same checklist with the current people checked. A failed save keeps the selection and shows an error.
- LAB-3512, host defaults: signed in, the Host row starts with the member's name and email. A proposed third value, Host team, sits under Host name with a visible label. Host team is the member's own team affiliation. The page that opens the form does not change it: an admin with no team gets an empty Host team, also from a team profile. All three stay editable. Signed out, the page asks to sign in, as today.
- LAB-3512, after submit: Submit Event (not Save as draft) offers one attendance step. From a team profile it is the team checklist with the submitter checked ("Skip" or "Add to event"). From the own profile it is "Are you going to <event>?" ("Not now" or "I'm going"). Then the member lands on the edit page, as today.
- Own profile door to submit: the Add event picker ends with "Can't find your event? Submit event". The member profile gets no new header button.

## URL state

`?view=team|profile|submit`, `&viewer=lead|admin|member|signed-out`, `&entry=team|profile` (where the submit form was opened from), `&empty=1` (no team events), `&fail=1` (the next save fails once).

## Gate evidence (develop 3a93778d)

- `components/page/team-details/TeamEventsSection/TeamEventsSection.tsx`: today "Add event" goes to `/events/submit?team=<uid>` when `EVENTS_LOCAL_SUBMIT && isTeamLeaderOrAdmin`.
- `components/page/team-details/utils/isTeamLeaderOrAdmin.ts`: an admin (RBAC `directory.admin.full`) or a lead of the team.
- The prototype calls production's `isTeamLeaderOrAdmin` directly, so the gate cannot drift.
- `services/events/event-submission.types.ts`: `EventFormValues` has `hostName`, `hostEmail` and `coHosts` only. Host team is a proposed field. It needs a form and API change.

## Reuse map

IMPORT DIRECTLY

- `DetailsSection`, `DetailsSectionHeader`, `HeaderActionBtn`, `DetailsSectionGreyContentContainer`, `Button`, `Checkbox`, `Modal` (both), `toast`, `FormField`.
- `EventCards`: `UpcomingEventCard`, `PastEventCard`, `EventCardGrid`, `EventCardsPanel`, `EventGroupLabel`, `GoingMark`.
- Submit form: `ProfileSection`, `EventFormProvider`, `FieldError`, `defaultEventFormValues`, `EVENT_FORM_TEXT`.
- `isTeamLeaderOrAdmin`, `eventRangeText`, `eventTile`, `getDefaultAvatar`.
- SCSS: `IrlGatheringModal.module.scss` (modal chrome), `OwnerControls.module.scss` (picker), `HomeV2.module.scss` (event rows), `MemberMultiSelect.module.scss` (member rows), `NewsShareMenu.module.scss` (⋯ menu), `EventForm.module.scss`, `HostSection.module.scss`, `SubmitEventPage.module.scss`, `ConfirmDialog.module.scss`.

COPY + SIMPLIFY

- `TeamEventsSection` + `TeamProfileEvents` (drawer, prefetch, Show all dropped).
- `OwnerMemberEventsSection` + `MemberEventsSection` (drawer and write hook dropped).
- `AddEventPicker` (title, all-added text and a footer slot added).
- `EventCardMenu` (one item: "Manage attendance").
- `SubmitEventPage` + `EventForm` + `HostSection` (Access, Registration, Format, Dates, Description and Tags left out; they do not change).
- `ConfirmDialog` ("Not now" in place of its fixed "Cancel": after a submit, "Cancel" reads as "cancel the event").

NEW

- `WhoIsGoingStep`: MemberMultiSelect's option rows drawn in place, in the gathering modal chrome. The dropdown form clips in the modal, and LAB-3512 asks for no search step.
- The proposed Host team field, with a visible "Host team" label (the host name and email fields have placeholders only).

## Tests and lessons applied

- Lesson 29: the team header has two doors with two destinations. The submit door is not inside the Add event picker on the team profile.
- Lessons 2, 27: both team doors are the same `HeaderActionBtn`. The picker, cards and ⋯ menu are production's.
- Lesson 20: add and remove are one object, the checklist.
- Lesson 24: rows are people; the event is the summary at the top of the step.
- Lessons 1, 3: the own-profile submit door sits where the question "my event is not listed" comes up.
- Lesson 4: after a submit, the attendance step is an offer. Skip and Not now change nothing.
- Lesson 6: "Submit event" opens the page titled "Submit Event".
- Lesson 36: on a phone, footer buttons are two equal halves; on desktop they hug their labels at the right.
- Lesson 15: no invented explanatory copy. Copy makes no claim about timing while an event waits for approval.

## TBD (for Anuj and Vova)

- Host team default for a member on more than one team.
- When attendance shows while a submitted event waits for approval.
- Which members a lead can add, and whether added members get a notice. Privacy of attendance.
- Rules for past events (the prototype lists upcoming events only).
- Large teams: the checklist has no search.
- Production draws an empty panel when a lead sees a team with no events. The prototype shows the member profile's empty text.

## Checks

```
npx jest --coverage=false --testPathIgnorePatterns=/node_modules/ --testPathPattern=prototypes/entries/lab-3488-team-event-attendance
npx eslint prototypes/entries/lab-3488-team-event-attendance prototypes/registry.ts
```

The repo's jest config ignores `prototypes/`, so the flag above runs this entry's tests.

## Render notes

- In a worktree with a symlinked `node_modules`, Turbopack cannot find `next`. Set `turbopack.root` to the parent folder for a local run only. Do not commit that change.
- On phones, the toast container is wider than the screen. This entry adds the kit's `min-width: min(430px, 100vw)` fix, scoped to its own page.
- On phones, the picker and the checklist modal end under their footer. Production's Add event picker has the same chrome and the same result.
