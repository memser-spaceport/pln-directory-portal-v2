# alignment-assets Specification

## Purpose

The Alignment Assets pages (`/alignment-asset`): the PLAA overview, trust holdings, rounds and the feedback board.

## Requirements

### Requirement: The feedback form's type switch slides its pill

The "Feedback type" group in the new feedback form (New feature, Bug, Improvement) SHALL use `PillSwitch` as a group of toggle buttons (LAB-3481). The selected type's look (brand border, light blue fill) SHALL be one pill that slides to the type pressed. The form SHALL open with focus on the first type. The type SHALL go into the submitted values as before. The edit form SHALL not show the group.

#### Scenario: Choosing Bug

- **WHEN** the member presses Bug in the new feedback form
- **THEN** the pill slides from New feature to Bug
- **AND** Bug is pressed and New feature is not
