## 1. Data

- [x] 1.1 `EventHostLink` (wire) and `EventFormHostLink` (form, with the picture); `hostLink` and `coHosts[i].link` in the form values and the write body.
- [x] 1.2 `toEventBody` sends `{ kind, uid }` or `null` per row.
- [x] 1.3 `toEditableEvent` reads `details.host.link` and `details.coHosts[i].link` (`toHostLink`), with the picture from the matching `match`.

## 2. Form

- [x] 2.1 `HostSection.tsx`: a pick sets the row's link; typing clears it; Add Co-Host starts with none.
- [x] 2.2 `HostNameField.tsx`: the linked picture inside the field and the "Linked to" description; exclusion by uid for linked rows.

## 3. Tests and checks

- [x] 3.1 Component, service and compiled-style tests; each new test checked against a mutant.
- [x] 3.2 ESLint on the touched files, Prettier, `tsc --noEmit`, the events and event-form Jest suites.
- [x] 3.3 `openspec validate lab-3655-event-host-links --strict`; archived into `openspec/specs/events/spec.md` with `--no-validate` (the base spec already fails --strict on "An event that has ended shows who went").
