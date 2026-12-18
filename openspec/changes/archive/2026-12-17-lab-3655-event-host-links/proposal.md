## Why

A host picked from the suggestions (LAB-3655 step 1) was only a name: the drawer's "Hosted by" and the Who hosts rail linked it to the profile only when the directory had exactly one visible member or team with that name (LAB-3637). Two members with the same name, or a later rename, left it as plain text. The scope change: a picked host or co-host stays linked to that member or team by uid.

Linear: [LAB-3655](https://linear.app/protocollabs/issue/LAB-3655) (FE part). Backend: the same branch `lab-3655` stores the link (`hostLink`, `coHosts[i].link`) and returns it on the event read.

## What Changes

- Picking a suggestion links that row to the picked member or team (`{ kind, uid }`) as well as filling its name. An edit of the row's name clears the link, so typed text is free text again, unless it ends on the picked or loaded name and no other row holds that profile, which brings the link back. Removing a row removes its link; an added row starts with none.
- Submit and Save send `hostLink` and `coHosts[i].link`: `{ kind, uid }` for a picked or loaded link, `null` once the name was edited, and no key for a row whose link was never set or read (a hidden profile's link stays stored). The picture is kept in the form only and never sent.
- The edit form reads the saved links from the event read (`details.host.link`, `details.coHosts[i].link`) and sends them back unchanged.
- A linked row shows the profile's picture (20px) inside its name field, before the text, and the input is described by its message (when one shows) and by "Linked to <name>'s profile".
- A row's suggestions leave out the member or team linked in another row, not a namesake with another uid. An unlinked row still leaves out its name, as before.
- The drawer's "Hosted by", Preview and the edit page's summary keep one host per matched profile, so namesakes linked to two people both show, with their pictures.
- The Who hosts rail counts a matched host as its member or team.

Out of scope:

- The Who hosts Host filter stays by name, so either namesake row lists both people's events.
- Old events: not backfilled.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `events`: the submit and edit forms keep and send the member or team a host was picked from.

## Impact

- Services: `event-submission.types.ts` (`EventHostLink`, `EventFormHostLink`, `hostLink`, `coHosts[i].link`), `event-form.ts` (`toEventBody`), `event-form-view.ts` (`toEditableEvent`), `event-hosts.ts` (`toHostLink`, `uniqueHosts` by match), `all-events.side.ts` (`whoHosts`), `event-drawer.types.ts` (`link` on the host and co-hosts).
- Components: `HostNameField.tsx` (link, picture, description, exclusion by uid), `HostSection.tsx`, their SCSS modules (the picture dims with a disabled field); `EventSummary.tsx` and `SideCards.tsx` (row keys); `FormField.tsx` declares `aria-describedby`.
- API: the write bodies gain two optional fields; no new route. No analytics event.
