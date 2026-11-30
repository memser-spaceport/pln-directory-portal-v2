# Proposal

## Why

LAB-3400: more members should find and use Office hours. Schedule Meeting in the profile header hid the Office Hours section's purpose, and a visitor had no way to ask a member with no Office hours link for time.

## What Changes

- Schedule Meeting moves from the member profile header back into the Office Hours section.
- The header keeps only "Request an intro", and shows nothing where it used to show Schedule Meeting.
- An eligible visitor sees "Request time" in the Office Hours section of a member with no Office hours link, and sends one message to `POST /v1/time-requests`.
- The notification hub knows the `OFFICE_HOURS_REQUEST` category.

## Capabilities

### New Capabilities

- `office-hours`: Schedule Meeting in the section, Request time, and the Office hours notification.

### Modified Capabilities

- `intro-requests`: the member page header no longer shows Schedule Meeting.

## Impact

- Member page and team applicants pane: header contact action and Office Hours section.
- New `services/time-requests` service and mutation hook.
- Notification hub label, icon and action text.
