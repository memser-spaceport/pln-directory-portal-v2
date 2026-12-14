# Tasks

## 1. Schedule Meeting

- [x] 1.1 Remove Schedule Meeting from the header contact action
- [x] 1.2 Show Schedule Meeting in the Office Hours section for a visitor with `oh.demand.read`

## 2. Request time

- [x] 2.1 Eligibility: signed in, not the owner, not an admin, no link, `oh.demand.write`, cannot request an intro
- [x] 2.2 Section, button, dialog and `POST /v1/time-requests` mutation
- [x] 2.3 Success toast and "Time requested"; error toast keeps the dialog open

## 3. Notifications

- [x] 3.1 `OFFICE_HOURS_REQUEST` label, icon and action text

## 4. Tests

- [x] 4.1 Header contact action, eligibility matrix, send success and failure, Schedule Meeting in the section, notification category
