## 1. Lookup

- [x] 1.1 `HostSuggestion` in `services/events/event-submission.types.ts`; `EVENT_HOSTS` in `services/events/constants.ts`.
- [x] 1.2 `searchHosts(query)` in `event-submission.service.ts`: trimmed, nothing under 2 characters, `encodeURIComponent`, malformed items dropped.
- [x] 1.3 `useHostSuggestions(query)` in `hooks/useEventSubmission.ts`, gated at 2 characters.

## 2. Form

- [x] 2.1 `HostNameField.tsx` and `HostNameField.module.scss` (reuses `VenueField.module.scss` list and option rules).
- [x] 2.2 `HostSection.tsx`: the host and every co-host name use it, leaving out the other rows' names.
- [x] 2.3 `FormField.tsx`: declare the combobox props that `{...rest}` already passes to the input.

## 3. Tests and checks

- [x] 3.1 Service, hook, component, form and compiled-style tests; each new test checked against a mutant.
- [x] 3.2 `npm run lint` on the touched files, Prettier, `tsc --noEmit`, the events and event-form Jest suites.
- [x] 3.3 `openspec validate lab-3655-event-host-suggestions --strict --json`; archived by hand into `openspec/specs/events/spec.md` after "Host and co-hosts" (the CLI refuses: the base spec already fails --strict on "An event that has ended shows who went").
