# event-calendars

## ADDED Requirements

### Requirement: Subscribe motion

A new subscription, or a calendar just created, SHALL be shown joining "Your calendars" with the prototype's motion (events-page-redesign, LAB-3705) on All Events' "Your calendars" card. After a pointer press, a chip with the row's marks and name SHALL fly from the pressed button into the row, which opens empty while it flies. Landed, the card SHALL light up and fade back, its row SHALL lift and its bell SHALL ring. With the row off screen the chip SHALL fade out at the edge it is behind and the row SHALL grow in; after a keyboard press the row SHALL grow in with no chip.

"Show" in the toast SHALL close it, scroll to "Your calendars" and play the highlight again; when the subscription has since been taken back, nothing SHALL light up. "Show" SHALL have a visible keyboard focus ring. On a phone the toast SHALL fit the screen, with "Show" and its ✕ visible, however long the name. The Calendars page and a calendar's own page SHALL have neither the motion nor "Show".

The motion SHALL NOT hold up the API call or the toast, and the row's content SHALL show even if a flight never ends. When the API refuses the follow, or the member takes it back, the chip SHALL go and nothing SHALL be marked as new. With reduced motion on, nothing SHALL fly, grow, lift, ring or scroll smoothly: the row is there at once, and a still tint marks it for a moment.

#### Scenario: Subscribe on All Events

- **GIVEN** a member on All Events filtered to Neurotech, with "Your calendars" in view
- **WHEN** they click "Subscribe"
- **THEN** a "Neurotech" chip flies into "Your calendars", the card lights up, and the toast has "Show"

#### Scenario: Your calendars is off screen

- **GIVEN** a member on a phone, scrolled past "Your calendars"
- **WHEN** they subscribe and press "Show" in the toast
- **THEN** the page scrolls to "Your calendars" and the new row lights up again

#### Scenario: Reduced motion

- **GIVEN** a member whose system asks for reduced motion
- **WHEN** they subscribe to Neurotech
- **THEN** Neurotech is in "Your calendars" at once and nothing flies

## MODIFIED Requirements

### Requirement: Follow

A signed-in member SHALL be able to follow a focus area, a city or another member's shared calendar with "Subscribe" (a plus), which reads "Subscribed" (a grey tick) while they follow it; a second press unfollows. Every visible text about calendars SHALL say subscribe, never follow (LAB-3705); the API, the code and the analytics keep "follow", and so does Follow outside calendars (teams, members, gatherings, news). The button's accessible name SHALL be "Subscribe to <name>" or "Subscribed to <name>". The change SHALL show at once and SHALL be undone, with the toast "Could not update your calendars. Try again.", when the API refuses it. A follow SHALL toast "You're subscribed to <name>.", with "Show" on All Events' List (see "Subscribe motion"). A city SHALL count as followed whatever its case, and "Your calendars" SHALL show the spelling the API stored. Signed out, "Subscribe" SHALL open the sign-in prompt.

A calendar SHALL send no email and no push about new events, and no text SHALL promise one. What a member gets SHALL be said before they act (LAB-3714, LAB-3705): on the Calendars page, in the calendar modal, and in the header card of a calendar's page that has Subscribe. All Events' focus area and city headers SHALL NOT carry the line, since it would push the event list down. "Your calendars" lists calendars, not their events, so no text SHALL say the events show there.

While a calendar write (create, edit, delete, follow, unfollow) is in flight, the member's calendars and follows SHALL NOT be reloaded, so a button never shows the state from before the press; they SHALL be reloaded once the write settles.

#### Scenario: Follow on the Calendars page holds

- **GIVEN** the member's calendars were loaded a while ago
- **WHEN** they press "Subscribe" on AI & Robotics and it joins "Your calendars" before the API answers
- **THEN** the button reads "Subscribed" throughout, never "Subscribe" again

#### Scenario: A failed follow

- **GIVEN** the API is down
- **WHEN** a member presses "Subscribe" on Neurotech
- **THEN** the button reads "Subscribed", then "Subscribe" again, with the error toast
