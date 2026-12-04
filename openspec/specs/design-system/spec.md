# design-system Specification

## Purpose

Shared UI behaviour that looks the same on every page. First rule: the copied state of a copy control (LAB-3480).

## Requirements

### Requirement: One copied state for a copy control

A copy control SHALL show the copied state on the control itself for 2 seconds. A new press SHALL start the 2 seconds again, and the newest press SHALL win. Labels SHALL be "Copied" or "<Thing> copied", with no "!". A polite live region SHALL read the new label.

#### Scenario: Copy succeeds

- **WHEN** the member presses a copy control and the copy succeeds
- **THEN** an icon becomes a tick, and the text, or for an icon-only control the name and tooltip, says the copied label
- **AND** a control with no icon changes only its text, and no tick appears

### Requirement: A refused copy says so

When the browser has no clipboard or refuses the write, the control SHALL say "Copy failed" for 2 seconds, keep its own icon, and send no copy event.

#### Scenario: Clipboard refused

- **WHEN** the clipboard refuses the write
- **THEN** the control says "Copy failed", shows no tick, and sends no copy event
