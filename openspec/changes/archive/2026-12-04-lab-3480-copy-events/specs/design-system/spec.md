## ADDED Requirements

### Requirement: A refused copy from a field selects the text

When a copy control copies text that a field on screen shows, and the clipboard refuses the write, the page SHALL select the text in the field and show "Press Ctrl+C or ⌘C to copy it." next to it.

#### Scenario: Embed code refused

- **WHEN** the clipboard refuses the copy of text that a field shows
- **THEN** the control says "Copy failed", the field text is selected, and the line "Press Ctrl+C or ⌘C to copy it." shows
