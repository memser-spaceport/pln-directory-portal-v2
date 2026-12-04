## ADDED Requirements

### Requirement: Events copy controls use the shared copied state

The drawer's Copy link and the Embed dialog's Copy link and Copy code SHALL use the shared copied state of the design system (LAB-3480): `useCopyToClipboard`, 2 seconds, "Copy failed" on a refused copy, and a polite live region. The text-only Embed buttons SHALL NOT get an icon. The copied links, the code and the events SHALL NOT change; an event SHALL go out only when the copy succeeds.

#### Scenario: The drawer link is refused

- **GIVEN** an open event drawer and a browser that refuses the clipboard
- **WHEN** the viewer presses "Copy link"
- **THEN** the button reads "Copy failed" with its link icon, the live region reads "Copy failed", and `event-drawer-link-copied` does not go out

#### Scenario: The embed code is refused

- **GIVEN** the Embed dialog and a browser that refuses the clipboard
- **WHEN** the member presses "Copy code"
- **THEN** the button reads "Copy failed" for 2 seconds, the embed code is selected, "Press Ctrl+C or ⌘C to copy it." shows under it, no toast shows, and `events-embed-code-copied` does not go out
