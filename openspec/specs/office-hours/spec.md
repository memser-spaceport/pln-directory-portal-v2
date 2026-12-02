# office-hours Specification

## Purpose

A member's Office Hours section on their profile lets a signed-in visitor book the member's office hours, or, when the member has no Office hours link, ask the member for time.

## Requirements

### Requirement: Schedule Meeting sits in the Office Hours section

A signed-in visitor with the `oh.demand.read` permission sees Schedule Meeting in the Office Hours section of another member's page when that member has an Office hours link. The button sits on the right of the section's lede, with the past bookings count under it once the member has five or more. Below 960px it spans the row. The profile header shows no Schedule Meeting. The member sees no Schedule Meeting on their own profile. A press opens the notice dialog, or the link itself when the visitor turned the notice off. A link the owner or an admin knows is broken opens the "Unable to Schedule Meeting" dialog instead. The team applicants pane follows the same rules, and drops the section where it does not offer booking.

#### Scenario: Visitor who may book

- **GIVEN** a signed-in member with `oh.demand.read`
- **WHEN** they open the page of a member with an Office hours link
- **THEN** the Office Hours section shows Schedule Meeting
- **AND** the profile header shows no Schedule Meeting

#### Scenario: Own profile

- **GIVEN** a member with an Office hours link
- **WHEN** they open their own profile
- **THEN** the Office Hours section shows no Schedule Meeting

### Requirement: An eligible visitor can request time

A visitor sees the Office Hours section with "Request time" on a member page when all of these hold: they are signed in, the page is not their own, they are not a directory admin, the member has no Office hours link, they have the `oh.demand.write` permission, and they cannot request an intro. A visitor never sees both "Request time" and "Request an intro". The section stays hidden until both permissions are known. For any other visitor on a member with no Office hours link, the page shows no Office Hours section, as before. The team applicants pane follows the same rules where it shows the Office Hours section.

The section is titled "Office Hours" with the lede "{First} hasn't set up office hours yet. Ask for a time, and we'll email {First} your note." The button is the calendar icon and "Request time" in the glossy primary style.

#### Scenario: Eligible visitor

- **GIVEN** a signed-in member with `oh.demand.write` who cannot request an intro
- **WHEN** they open the page of another member with no Office hours link
- **THEN** the Office Hours section shows "Request time"

#### Scenario: Visitor who can request an intro

- **GIVEN** a signed-in member who can request an intro
- **WHEN** they open the page of a member with no Office hours link
- **THEN** the page shows "Request an intro" and no "Request time"

#### Scenario: Not eligible

- **GIVEN** a directory admin, or a member without `oh.demand.write`
- **WHEN** they open the page of a member with no Office hours link
- **THEN** the page shows no "Request time"

### Requirement: The request form sends one required message

"Request time" opens a dialog titled "Request time with {Name}". It says "{First} hasn't set up office hours. We'll email {First} your note with a link to your profile, and {First} gets back to you directly. Nothing is booked until then." The one field, "What would you like to talk about?", is required, holds up to 1000 characters and shows a count. Its placeholder is "The topic, why {First}, and roughly when suits you". "Send request" is disabled while the field is blank or a send is running. The send posts `{ targetMemberUid, message }` to `POST /v1/time-requests` with the trimmed message.

#### Scenario: Blank message

- **GIVEN** the dialog is open
- **WHEN** the field is empty or only spaces
- **THEN** "Send request" is disabled

### Requirement: A sent request confirms and replaces the button

After a successful send the dialog closes and a toast says "Request sent. We emailed {First} — they'll reply to you directly." The button becomes the text "✓ Time requested" and the lede becomes "We emailed {First} your request. They'll reply to you directly." This lasts for the page session. A failed send shows an error toast with the server's message, or "The request could not be sent. Try again.", and the dialog stays open with the message.

#### Scenario: Successful send

- **GIVEN** an eligible visitor who typed a message
- **WHEN** they press "Send request" and the server accepts it
- **THEN** a confirmation toast shows
- **AND** the section shows "Time requested"

#### Scenario: Failed send

- **GIVEN** an eligible visitor who typed a message
- **WHEN** the server rejects the send
- **THEN** an error toast shows
- **AND** the dialog stays open with the message

### Requirement: The member gets an Office hours notification

A time request reaches the member as an in-app notification with the category `OFFICE_HOURS_REQUEST`. The notification hub labels it "Office hours", draws the calendar icon, and its link reads "View profile" unless the notification carries its own link text.

#### Scenario: Notification in the hub

- **GIVEN** an `OFFICE_HOURS_REQUEST` notification
- **WHEN** the member opens the notification hub
- **THEN** the item shows the "Office hours" label and the calendar icon
