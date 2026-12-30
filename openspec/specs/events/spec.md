# events Specification

## Purpose

The event drawer: one place in the Directory where a signed-in member opens a single IRL event, sees who is going, says they are going to that event, chooses whether it shows on their profile, and adds their plans for the gathering.

## Requirements

### Requirement: The event drawer is behind a flag

The event drawer SHALL be available only when the build flag `NEXT_PUBLIC_SHOW_EVENT_DRAWER` is `true`. With the flag off, no page SHALL open the drawer, and every entry point SHALL behave as it does today.

#### Scenario: Flag off

- **GIVEN** the build has `NEXT_PUBLIC_SHOW_EVENT_DRAWER` unset
- **WHEN** a signed-in member opens `/` and a member profile
- **THEN** event rows and cards link where they link today
- **AND** no event drawer opens

#### Scenario: Flag on

- **GIVEN** the build has `NEXT_PUBLIC_SHOW_EVENT_DRAWER=true`
- **WHEN** a signed-in member opens an upcoming event card on a member profile
- **THEN** the event drawer opens on that event

### Requirement: The drawer shows one event as the events app draws it

The drawer SHALL follow the redesigned drawer prototype (LAB-3361, `prototypes/entries/event-drawer-redesign`): 640px wide, the full width on a narrow screen. It SHALL open on one event and show, top to bottom:

1. A toolbar that stays at the top while the drawer scrolls (LAB-3361). On the left: "Copy link", which copies `/events/all?event=<uid>` on the current site and reads "Copied" for two seconds (only its icon on a phone). The drawer SHALL NOT show "Open in PL Events" or another link to the PL events app, also in the embed, because the event data will move to LabOS (LAB-3420). On the right: previous and next, when the page that opened the drawer passes a list of more than one event (see the All Events requirement); then Close.
2. The event's picture as a 56px thumbnail when it has one (on the All Events page and its embed, the event's generated cover when it has none, LAB-3540 section 4), beside the title and "Hosted by <hosts>" ("A and B", "A, B and C"). A host the directory matches to one member or team SHALL show its picture and link to its profile; any other host SHALL be its name as plain text (see "Matched hosts link to their profile", LAB-3639).
3. A date row: a tile with the month and day, then the day ("Thursday, November 19", or "Tue, Dec 1 – Sat, Dec 5" for an event across days) and the time with its zone ("6:00 PM – 9:00 PM · UTC−5"), all in the event's own time zone: the one the event has, otherwise its gathering's, otherwise UTC (LAB-3404). Once the event has ended, a day in a year other than the current one SHALL carry its year (LAB-3418): "Tuesday, November 4, 2025", "Mon, Jun 30 – Fri, Jul 4, 2025", and over New Year a year on each end, "Tue, Dec 30, 2025 – Fri, Jan 2, 2026". Both years are read in the line's own time zone. An event that has not ended SHALL carry no year, and the line SHALL NOT change while the drawer is open. An event whose end is before its start SHALL be on its first day, as on its card, and neither the day nor the time SHALL read backwards. When the dates can't be read, the row SHALL show the events app's date line instead.
4. A place row with a pin tile: the address for an in-person event; "Online" with "Link sent after you register" for an online event ("Online event" once it has ended); the address with "Hybrid, also online" under it for a hybrid event (LAB-3283). When the event has a map link (the events service's `location_url`) and an address, the place text and its arrow SHALL be one link that opens the map in a new tab, as on the PL events app (LAB-3324). An event without a map link, or whose map link is not an `http` or `https` address, SHALL show the place as plain text with no arrow. "Online" SHALL never link to a map.
5. The event's own page (for example its Luma page) when it has one, as a link under the place row (LAB-3271). The link SHALL open in a new tab. It SHALL show the address without `https://`. The row SHALL look like the other fact rows (LAB-3333, LAB-3361): a link icon in a tile like the place row's, then the link text styled like the day line, with no arrow. Only `http` and `https` links SHALL appear in this row or the Register action.
6. An access row when the access is known, with an icon and two lines: "Invite only / The hosts approve each guest", "Paid / Tickets on the host's site" or, on one line, "RSVP to save your spot" (LAB-3283, LAB-3407). The events service's `OPEN` access SHALL read as the last one and never as "Free": it does not say that an event costs nothing. Once the event has ended the row SHALL keep what the event was and drop the ask: "Invite only" as before, "Paid" on one line, and no row in place of "RSVP to save your spot" (LAB-3426). Mode and access SHALL NOT show as badges.
7. The going card, or the ended card once the event has ended (see below).
8. "About": the description, then the focus areas as neutral badges under the label "Focus areas", then the topics as neutral badges, under the label "Topics" when the event also has focus areas (LAB-3404). The events portal tags an event with focus area codes and with topics. The focus areas SHALL show by name, never by code: FA1 "Digital Human Rights", FA2 "Economies & Governance", FA3 "AI & Robotics", FA4 "Neurotech". Every other tag is a topic.
9. "Agenda": a row per session with its time beside its title and description, under a day title ("Tue, 1st Dec") when the agenda spans several days.

A block whose data is empty SHALL be left out rather than shown empty. On a narrow screen the drawer SHALL take the full width.

The place row SHALL show the venue instruction under the venue when both are present (LAB-3454). The event facts SHALL show a Social list with platform labels and links (LAB-3451). The list SHALL use `mailto:` for email and omit unused or invalid handles.

When both links are valid, the page row SHALL show the website and the Registration row SHALL show the registration link (LAB-3456). Register SHALL open `registrationUrl`, then the "Registration" resource, then the website, in that order. The page row SHALL keep the registration link as the fallback when the website is absent (LAB-3334). An ended event SHALL omit the separate Registration row.

#### Scenario: The year of an ended event

- **GIVEN** today is November 25, 2026, and an event that ran on November 4, 2025
- **WHEN** a viewer opens it
- **THEN** its day line reads "Tuesday, November 4, 2025"
- **AND** an event that ended on October 5, 2026, and an upcoming one in January 2027, carry no year

#### Scenario: The year is the line's own

- **GIVEN** an ended event at 9 PM on December 31, 2025 in New York, which is already 2026 in UTC
- **WHEN** a viewer opens it in 2026
- **THEN** its day line reads "Wednesday, December 31, 2025"

#### Scenario: Event with its own page

- **GIVEN** event A with the page `https://lu.ma/labweek-lisbon`
- **WHEN** a viewer opens event A
- **THEN** the drawer shows "lu.ma/labweek-lisbon" under the place row
- **AND** pressing it opens that page in a new tab

#### Scenario: Event without a page

- **GIVEN** event B without a page
- **WHEN** a viewer opens event B
- **THEN** the drawer shows no link row

#### Scenario: Event with a map link

- **GIVEN** event C with the map link `https://www.google.com/maps/search/?api=1&query=Lisbon`
- **WHEN** a viewer opens event C
- **THEN** the address and its arrow are one link to that map
- **AND** pressing it opens the map in a new tab

#### Scenario: Event without a map link

- **GIVEN** event D without a map link
- **WHEN** a viewer opens event D
- **THEN** the drawer shows the address as plain text with no arrow

#### Scenario: Event with focus areas and a topic

- **GIVEN** an event tagged `FA3`, `FA4` and "Conference"
- **WHEN** a viewer opens it
- **THEN** About shows "AI & Robotics" and "Neurotech" under "Focus areas", and "Conference" under "Topics"

#### Scenario: Event with its own time zone

- **GIVEN** an event with the time zone `America/Chicago` in a gathering that has none
- **WHEN** a viewer opens it
- **THEN** the date row shows the Chicago day and time

#### Scenario: Event with agenda and tags

- **GIVEN** an upcoming in-person event with `OPEN` access, two tags, one host, a description and a two-day agenda
- **WHEN** a member opens it
- **THEN** the drawer shows the title, "Hosted by" the host, the date tile with the days and the time, the address, "RSVP to save your spot" on one line, the description with both tags under it, and both agenda days
- **AND** no mode or access badge

#### Scenario: Hybrid event

- **GIVEN** a hybrid event in Lisbon
- **WHEN** a viewer opens it
- **THEN** the place row reads the Lisbon address with "Hybrid, also online" under it

#### Scenario: Access unknown

- **GIVEN** an event whose access is not known
- **WHEN** a viewer opens it
- **THEN** the drawer shows no access row

#### Scenario: Event without agenda or tags

- **GIVEN** an event that has no agenda and no tags
- **WHEN** a member opens it
- **THEN** the drawer shows no Agenda block and no tags row
- **AND** the rest of the event shows as usual

#### Scenario: No link to the PL events app

- **GIVEN** event A whose events-app id is `abc`, and the PL events app has an address
- **WHEN** a viewer opens event A, on All Events or in the embed
- **THEN** the drawer shows no "Open in PL Events" and no link to the PL events app

#### Scenario: Copying the link

- **WHEN** a viewer opens event A and presses "Copy link"
- **THEN** `/events/all?event=<A's uid>` on the current site is on the clipboard
- **AND** the button reads "Copied" for two seconds

#### Scenario: Event no longer available

- **GIVEN** an event that was deleted after the card was drawn
- **WHEN** a member opens it
- **THEN** the drawer says the event is no longer available, with a way to close it

#### Scenario: The event fails to load

- **GIVEN** the request for the event fails for a reason other than a missing event
- **WHEN** a member opens it
- **THEN** the drawer says it couldn't load the event, with "Try again" and a way to close it

### Requirement: Matched hosts link to their profile

In the drawer's "Hosted by", a host or co-host that the events API matches to one member or one team SHALL show a 20px picture before its name: a team's logo as a rounded square, a member's photo as a circle (LAB-3639, Polina's prototype). With no picture on file it SHALL show the generated mark for its name. Its name and picture SHALL be one link to that member's or team's LabOS profile, opening in a new tab.

#### Scenario: A team host and a member co-host

- **GIVEN** an event hosted by "Protocol Labs", which matches one team, and co-hosted by "Jane Doe", which matches one member
- **WHEN** a visitor opens it in the drawer
- **THEN** "Hosted by" shows the team's logo as a rounded square and "Protocol Labs" as a link to that team's profile
- **AND** "and" then Jane's photo as a circle and "Jane Doe" as a link to her profile
- **AND** each link opens in a new tab

#### Scenario: A match with no picture

- **GIVEN** a co-host that matches one member who has no photo
- **WHEN** a visitor opens the event in the drawer
- **THEN** the co-host shows the generated mark for its name and still links to the member's profile

#### Scenario: Enter opens a link in the drawer

- **GIVEN** the drawer shows a matched host, Register and the map link
- **WHEN** a keyboard user moves to one of them and presses Enter
- **THEN** it opens as a click would, and a button such as who's going acts once
- **AND** Enter in a text field of the drawer (the people search, the plans) still does not submit the plans or add a line

### Requirement: Unmatched hosts stay plain text

A host with no match SHALL show as its name in plain text, with no picture and no link. That includes a name that matches nobody, a name that matches more than one member or team, and every host when the events API sends no match at all (an older API). Old and new events SHALL look the same.

#### Scenario: A host that matches nobody

- **GIVEN** an event hosted by "PL", which matches no member and no team
- **WHEN** a visitor opens it in the drawer
- **THEN** "Hosted by PL" shows "PL" as plain text with no picture and no link

#### Scenario: A name shared by two teams

- **GIVEN** a host name that the events API returns with no match because two teams have that name
- **WHEN** a visitor opens the event in the drawer
- **THEN** the host is plain text with no picture and no link

#### Scenario: An API without matches

- **GIVEN** the events API sends hosts with no `match` field
- **WHEN** a visitor opens an event in the drawer
- **THEN** every host shows as plain text, as before this change, and the drawer shows no error

### Requirement: Hosted by shows each person once

The drawer's "Hosted by" SHALL show a matched host once per member or team, so namesakes both show, each linking to their own profile, and one profile named twice shows once (LAB-3655). A host with no match SHALL be left out when a matched host has its name (any case), in either order, or an earlier unmatched host has it. Preview and the edit page's summary SHALL draw the form's linked rows the same way, with pictures. The All Events lists SHALL keep one host per name, as before.

#### Scenario: Two people with one name

- **GIVEN** an event hosted by "Ada Lovelace" linked to member m1 and co-hosted by "Ada Lovelace" linked to member m3
- **WHEN** a visitor opens it in the drawer
- **THEN** "Hosted by" shows "Ada Lovelace and Ada Lovelace", linking to m1 and to m3

### Requirement: Host links in the embed

In the embed, the drawer SHALL show matched hosts as on LabOS, and each host link SHALL open the profile on LabOS in a new tab, never inside the framing site.

#### Scenario: A host link inside another site

- **GIVEN** `/events/embed` framed by another site
- **WHEN** a visitor opens an event hosted by a matched team and presses the team's name
- **THEN** the team's LabOS profile opens in a new tab and the framed page stays on the event

### Requirement: The drawer never opens empty

While the event loads, the drawer SHALL show the toolbar with Close, and placeholders shaped like the event (thumbnail and title, three fact rows, the going card). Pointing at or focusing a Home rail row, a profile event card or an All Events card that opens the drawer SHALL start loading that event. On a profile event card or an All Events card, pointing SHALL count only once the pointer has rested on that card for 150ms, and leaving the card first SHALL cancel it, so a list scrolled under the pointer loads nothing; focusing SHALL count at once. After the API answers any event read with 429 (too many requests), no event SHALL be loaded ahead, by pointing, focusing or the drawer's previous / next, for 60 seconds; opening an event SHALL still load it. A load ahead that failed SHALL NOT show in the drawer: opening that event SHALL load it again, on the placeholders.

#### Scenario: The event is still loading

- **GIVEN** a member opens an event that has not loaded yet
- **WHEN** the drawer appears
- **THEN** it shows the toolbar and loading placeholders, not an empty panel

#### Scenario: The event loads before the press

- **GIVEN** a signed-in member on Home
- **WHEN** they point at an upcoming event row, then open it
- **THEN** the event started loading when they pointed at the row

#### Scenario: Scrolling past cards loads nothing ahead

- **GIVEN** a member on Past of All Events, with the pointer over the list
- **WHEN** they scroll, so the cards pass under the pointer, and stop with it on one card
- **THEN** only the event of the card the pointer rests on, for 150ms or more, starts loading

### Requirement: The drawer shows the gathering and the event's attendees

Until the event ends (see "An event that has ended shows who went"), the drawer SHALL show a going card right after the fact rows, before About and the agenda (LAB-3225, LAB-3361), with up to three faces and "N members going" ("1 member going" for one). When the event has its own page, the card SHALL have "Register", which opens that page in a new tab. The drawer SHALL NOT show the event's gathering: no "<city> gathering" label, no gathering schedule link, no gathering resources (such as Telegram or shared notes) and no gathering event count (LAB-3283). The gathering stays behind the going card and the plans, which still save to it.

N SHALL count the members going to this event only. Members who said they are going to the gathering as a whole without naming an event SHALL NOT count.

#### Scenario: Count for one event

- **GIVEN** 12 members going to event A, and 5 members going to A's gathering without naming an event
- **WHEN** a member opens event A
- **THEN** the drawer reads "12 members going"

#### Scenario: One member going

- **GIVEN** one member going to event A
- **WHEN** a member opens event A
- **THEN** the drawer reads "1 member going"

#### Scenario: Nobody going yet

- **GIVEN** an event nobody has said they are going to
- **WHEN** a member opens it
- **THEN** the going card reads "Nobody has said they are going yet." instead of a count

#### Scenario: No gathering links

- **GIVEN** event A in the Lisbon gathering, which has a Telegram link and 5 events
- **WHEN** a member or an admin opens event A
- **THEN** the drawer shows no "Lisbon gathering" label, no Telegram link and no "View all events"
- **AND** "Yes, I'm going" and "Add your plans for Lisbon" work as before

### Requirement: The attendee list is for one event and searchable

The count SHALL open the list of that event's attendees inside the drawer, in place of the event, under the toolbar (LAB-3361): "Back to event", then the title "N going to <event>". It SHALL show the viewer first as "You", with their role and team, when they are going; that row is not a link. Each other row SHALL show the member's photo, name, role and team, and a tag for each role they have at this event (Host violet, Speaker green, Sponsor blue, as on the profile's events). A row SHALL open that member's profile in a new tab.

The shared search box SHALL filter by name or team once the member stops typing, or at once on Enter. With no match, the list SHALL say "Nobody going matches “<what they typed>”."

#### Scenario: Searching the list

- **GIVEN** an event with 40 attendees, three of them on the team "Lighthouse"
- **WHEN** the member opens "40 members going" and types "lighthouse"
- **THEN** the list shows those three members
- **AND** "Back to event" returns to the event

### Requirement: An event that has ended shows who went

An event has ended from its end time, the same instant for every viewer, not from the next day (LAB-3426). An event that spans several days has not ended before its end time on its last day. An event whose end is not a date never ends.

Once the event has ended, the drawer SHALL show the ended card in place of the going card, wherever the drawer was opened from:

- "This event has ended", with up to three faces and "N members went" ("1 member went" for one);
- when the viewer had said they were going, "You went" with the green check, and "You and N members" ("You and 1 member"), or "Nobody else said they were going." when they were the only one;
- "Nobody said they were going.", with nothing to press, when the count is 0.

The faces and the count SHALL open the list as before: for a signed-out visitor they start sign-in, and in the embed they are text. The list SHALL be titled "N went to <event>", and its other lines SHALL be in the past: "Nobody who went matches “<what they typed>”.", "Nobody said they were going.", "We couldn't load who went.".

The drawer SHALL have no "Are you going?", "Yes, I'm going", "Register", "RSVP on LabOS", "Add your plans", "Mark as not going" or bottom bar for an event that has ended. "Edit details" on the profile SHALL open the drawer on the event. The event's own page stays as a link among the facts.

A signed-out visitor, and the embed, SHALL NOT see who went to an invite-only event: no count, no faces and nothing to press, whatever count the API sends, and the card SHALL NOT say that nobody went. An event is invite only when its access is invite only or its type is `INVITE_ONLY`, also when its access says otherwise. For every other event and viewer the count SHALL show as it does before the end.

When the event ends while the drawer is open, the drawer SHALL change to this state, also when "Add your plans" or a picker over it is open (what was typed there is not saved). It SHALL NOT go back to the plans by itself when the end moves later. A press on "Yes, I'm going", "Mark as not going" or "Save" after the end SHALL save nothing and SHALL show this state at once.

#### Scenario: Others went

- **GIVEN** event A ended a minute ago with 12 members going, and the viewer had not said yes
- **WHEN** they open event A from any page, or at `/events/all?event=<A's uid>`
- **THEN** the card reads "This event has ended" and "12 members went"
- **AND** there is no going action, no plans action, no "Register" and no bottom bar

#### Scenario: The viewer went

- **GIVEN** a member and 12 others said they were going to event A, which has ended
- **WHEN** the member opens event A
- **THEN** the card reads "You went" with the green check, and "You and 12 members"
- **AND** pressing it opens "13 went to A"

#### Scenario: Nobody went

- **GIVEN** an event that ended and that nobody said they were going to
- **WHEN** a member opens it
- **THEN** the card reads "This event has ended" and "Nobody said they were going."

#### Scenario: The last day of an event across days

- **GIVEN** an event from December 1 to December 5 that ends at 6:00 PM in its time zone
- **WHEN** a member opens it on December 5, one second before 6:00 PM there
- **THEN** the card asks "Are you going?"
- **WHEN** they open it at 6:00 PM there
- **THEN** it shows the ended card

#### Scenario: It ends while the drawer is open

- **GIVEN** a member has event A open and has not said yes
- **WHEN** event A's end time comes
- **THEN** the card changes to "This event has ended" and the bottom bar goes away
- **AND** a press on "Yes, I'm going" after the end saves nothing and shows the ended card at once

#### Scenario: Signed out on an invite-only event

- **GIVEN** an invite-only event that has ended, with 12 members who went
- **WHEN** a signed-out visitor opens it, or a reader opens it in the embed
- **THEN** the card reads "This event has ended" with no count, no faces and nothing to press

#### Scenario: Ended in the embed

- **GIVEN** an event in `/events/embed` that has ended
- **WHEN** the reader opens it
- **THEN** the card reads "This event has ended" with "N members went" as text, and no "RSVP on LabOS"

### Requirement: A member says they are going to this event

The drawer SHALL be about one event (LAB-3234). A signed-in member with permission to mark attendance SHALL see the going card ask "Are you going?" with "Yes, I'm going" and, when the event has its own page, "Register" (LAB-3361). An online event, and an event with no city, SHALL belong to one shared gathering named Online, so the same question shows. The All Events page and the IRL gatherings list SHALL NOT show Online as a city. The drawer SHALL NOT show Online as a place, and the plans line SHALL read "Add your plans". Once less than half of the card is on screen, a bar SHALL stay at the bottom of the drawer with the same question, the count, "Register" and "Yes, I'm going", so a long description never hides the press (LAB-3271, LAB-3361); once the member is going, the bar reads "You're going" with "Register". The bar SHALL NOT show while the card is in view or on a sub-view. "Yes, I'm going" SHALL save attendance for this one event only and leave the member's other events unchanged. The card SHALL then read "You're going" in place, with "You and N members" (or "You're the first one going"), "Add your plans for <city>" and "Can't make it? Mark as not going". "Mark as not going" SHALL remove this event only.

Going SHALL always be visible to signed-in members: there is no "Show on my profile" choice.

#### Scenario: The question

- **GIVEN** a member with attendance permission who is not going to "Lisbon Founders Day"
- **WHEN** they open it
- **THEN** the going card asks "Are you going?" with "Yes, I'm going" and "Register"
- **AND** there is no "No" button and no "Show on my profile" checkbox

#### Scenario: An online event asks the same question

- **GIVEN** an approved online event and a member with attendance permission who is not going
- **WHEN** they open it
- **THEN** the going card asks "Are you going?" with "Yes, I'm going"
- **AND** the place reads "Online" and, once they are going, the plans line reads "Add your plans"

#### Scenario: "Yes, I'm going" stays in view

- **GIVEN** a member with attendance permission who is not going to event A, which has a long description
- **WHEN** they open event A on desktop or on a phone and scroll until the going card is mostly out of view
- **THEN** a bar at the bottom of the drawer asks "Are you going?" with "Yes, I'm going"
- **AND** scrolling back to the card removes the bar

#### Scenario: Going

- **GIVEN** a member with attendance permission who is not going to event A
- **WHEN** they open event A and press "Yes, I'm going"
- **THEN** they are saved as going to event A
- **AND** the card reads "You're going" and the count goes up by one
- **AND** the drawer stays on the event

#### Scenario: Other events at the same gathering are kept

- **GIVEN** a member going to event B at the same gathering as event A
- **WHEN** they say yes to event A
- **THEN** they are going to both A and B

#### Scenario: Marking as not going

- **GIVEN** a member going to events A and B at one gathering
- **WHEN** they open A and press "Mark as not going"
- **THEN** they are no longer going to A and still going to B
- **AND** the card asks "Are you going?" again

#### Scenario: Saving fails

- **GIVEN** the attendance request fails
- **WHEN** the member presses "Yes, I'm going"
- **THEN** an error toast shows and the card still asks
- **AND** the attendee count does not change

### Requirement: Members who cannot mark attendance see the event only

Until the event ends, a signed-in member without permission to mark attendance SHALL see the event and the attendees in a "Who's going" card, and SHALL NOT see the question, the bottom bar or any button that saves.

#### Scenario: Member without attendance permission

- **GIVEN** a signed-in member without `irlg.going.write` or directory admin
- **WHEN** they open an event
- **THEN** the drawer shows the event and "Who's going" with "N members going"
- **AND** there is no "Are you going?" question and no "Yes, I'm going" button

### Requirement: Signed-out visitors see the event and are asked to sign in

A signed-out visitor SHALL be able to open the drawer from Home (LAB-3271). The drawer SHALL show the event and, until the event ends, the going card SHALL ask "Are you going?" with "Yes, I'm going" as for a member (LAB-3361), with the same bottom bar. "Yes, I'm going" and the people count SHALL open the sign-in modal over the drawer, which stays open, so a visitor who signs in is back on the same event (LAB-3368, LAB-3371). Nothing SHALL save.

#### Scenario: Signed out

- **GIVEN** a signed-out visitor on Home with the event drawer flag on
- **WHEN** they open event A and press "Yes, I'm going"
- **THEN** the sign-in modal opens over the drawer, and the drawer stays on the event
- **AND** no attendance is saved

### Requirement: The member adds their plans for the event

Until the event ends, "Add your plans for <city>" SHALL open the plans sub-view inside the drawer, titled "Your plans for <city>", with "Back to event". It SHALL show the member's role at this event as Host, Speaker and Sponsor chips (any number; none means attending), "What are you planning for <city>?" with dates and topics, and the additional details (team, Telegram, office hours, notes). There SHALL be no events picker. "Cancel" and "Back to event" SHALL return to the event without saving; "Save" SHALL save in place and return to the event. The owner's "Edit details" on their profile SHALL open the drawer on this sub-view until the event ends, and on the event after that. Pickers open as modals above the drawer.

Save SHALL change the role of this event only. The dates, topics and details are the member's for the whole gathering.

#### Scenario: Choosing a role

- **GIVEN** a member going to events A and B at one gathering, as Speaker at B
- **WHEN** they open A, choose "Host" in "Add your plans" and press Save
- **THEN** they are Host at A and still Speaker at B
- **AND** the drawer returns to event A

#### Scenario: Saving the plans fails

- **GIVEN** a member in "Add your plans" who has changed their role and topics
- **WHEN** they press Save and the request fails
- **THEN** an error toast shows and the sub-view stays open with their changes

### Requirement: Escape and the backdrop close the top layer first

While a picker is open above the drawer, Escape and a click on the backdrop SHALL close only the picker. On the attendee list or in "Add your plans" they SHALL return to the event. Otherwise they SHALL close the drawer.

#### Scenario: Escape in the date picker

- **GIVEN** the date picker is open above "Add your plans"
- **WHEN** the member presses Escape three times
- **THEN** the date picker closes, then the drawer returns to the event, then the drawer closes

### Requirement: The drawer confirms what was saved

When the drawer closes, or steps to another event with previous or next, after a member said yes in it, and they are still going, the page that opened it SHALL show the toast "<event> is on your profile." The opening page SHALL then show the member as going.

#### Scenario: Toast after a yes

- **GIVEN** a member said yes to event A
- **WHEN** they close the drawer
- **THEN** a toast reads "A is on your profile."

### Requirement: Event drawer analytics

The drawer SHALL record these PostHog events, each with `event_uid`:

- `event-drawer-opened`, with `source` (`home`, `member-profile`, `team-profile`, `add-event`, `digest`, `all-events` or `embed`);
- `event-going-marked`, with `source`;
- `event-not-going-marked`, on "Mark as not going";
- `event-plans-saved`, with `roles`;
- `event-attendees-opened`;
- `event-drawer-link-copied`, on "Copy link" (LAB-3361);
- `event-drawer-stepped`, on previous or next, with `direction` (`previous` or `next`) and `source`; its `event_uid` is the event it moved to (LAB-3361).

#### Scenario: Going from Home

- **WHEN** a member opens event A from the Home rail and presses "Yes, I'm going"
- **THEN** `event-drawer-opened` is recorded with `source` = `home`
- **AND** `event-going-marked` is recorded with `event_uid` = A's uid and `source` = `home`

#### Scenario: Going from All Events

- **WHEN** a member opens event A on `/events/all` and presses "Yes, I'm going"
- **THEN** `event-going-marked` is recorded with `event_uid` = A's uid and `source` = `all-events`

### Requirement: The All Events page is native behind a flag

When the build flag `NEXT_PUBLIC_SHOW_EVENTS_PAGE_V2` is `true`, `/events/all` SHALL render the All Events page in LabOS, with no iframe. With the flag off, `/events/all` SHALL show the events app iframe exactly as before. The page SHALL be open to signed-out visitors, as before. It SHALL show the events that have not ended under "Live & upcoming" and those that have under "Past" (LAB-3418), published (approved) events only. Live & upcoming SHALL load on the server, signed out, from every page of `GET /v1/irl/events` (100 events a page), cached for five minutes; a failed page SHALL fail the load (LAB-3339).

#### Scenario: Flag off

- **GIVEN** the build has `NEXT_PUBLIC_SHOW_EVENTS_PAGE_V2` unset
- **WHEN** a visitor opens `/events/all`
- **THEN** the page shows the events app in an iframe, as before

#### Scenario: Flag on

- **GIVEN** the build has `NEXT_PUBLIC_SHOW_EVENTS_PAGE_V2=true`
- **WHEN** a visitor opens `/events/all`
- **THEN** the page shows the header, the toolbar with Live & upcoming selected, the focus area pills and the List view
- **AND** no iframe loads

#### Scenario: An event in progress stays until it ends

- **GIVEN** an event that started yesterday and ends tomorrow
- **WHEN** a visitor opens `/events/all`
- **THEN** the event is listed under today

#### Scenario: Past events are not under Live & upcoming

- **GIVEN** an event that ended yesterday and one that starts tomorrow
- **WHEN** a visitor opens `/events/all`
- **THEN** only the event that starts tomorrow is listed
- **AND** under Past, only the event that ended yesterday

#### Scenario: A pending event is not listed

- **GIVEN** an event that waits for approval
- **WHEN** any visitor opens `/events/all`
- **THEN** the event is not in any view

### Requirement: Past events load after the page

An event SHALL be past from its end instant, on the visitor's clock (LAB-3418). While the page stays open, an event that ends SHALL leave Live & upcoming and enter Past at that instant, with no reload. An event that has started on that clock, and that either of the page's lists has held, SHALL be in exactly one of the two until the visitor leaves the page, whatever order the lists load, refresh or go stale. An event that has not started SHALL be under Live & upcoming only while the page's newest list has it: one that a later list no longer has SHALL leave the page and SHALL NOT come back when its start time comes, and one that only the past events route has SHALL be in neither until it starts.

The browser SHALL ask for past events once, after the page has loaded, from `GET /api/events/past`, so the page's own HTML does not wait for them; showing the tab again, a filter, a tab, a view or a year SHALL NOT ask again. An embed SHALL ask only when its link has `when=past` and it does not show the Calendar. The route SHALL be the same for every visitor and read signed out: every page of `GET /v1/irl/events` (100 events a page, at most 6 calls at once, at most 20 pages), cached on the server for five minutes under a key that holds no clock, then the events that have started or start within 24 hours, newest first, on every read; the browser tells the ended ones by its own clock. Each of its calls SHALL be stopped after 10 seconds, which fails the load. Requests that come while it loads SHALL share that load, and a failed load SHALL NOT be kept. Its answer SHALL be `Cache-Control: private, max-age=300`, and a failure `no-store`. It SHALL fail as a whole, with 502, when a page fails or takes more than 10 seconds, when a page is not a list with a total, when a page is empty before the total is reached, or when there are more events than 20 pages hold (2,000); it SHALL leave out a row without a uid, a name or readable dates, and list an event once. An event in both the page's own newest list and the route's SHALL show once, as the page's newest list has it; one that has started and is no longer in it SHALL show as the list that came last has it, of those that say it has started. An event that ends on a day before the day it starts SHALL be a one-day event on its first day.

#### Scenario: The end instant

- **GIVEN** an event that ends at 6:00:00 PM
- **WHEN** it is 5:59:59 PM
- **THEN** it is under Live & upcoming and not under Past
- **AND** at 6:00:00 PM it is under Past and not under Live & upcoming, with no reload

#### Scenario: A list that loads again

- **GIVEN** the page open since before event E ended, with a past list from before that too
- **WHEN** E ends and the page's list loads again without E
- **THEN** E is under Past, once, until the visitor leaves the page

#### Scenario: An event cancelled before it starts

- **GIVEN** an upcoming event E on the page, and in the past events route's list too
- **WHEN** the page's list loads again without E
- **THEN** E is in neither tab, also once its start time has come, unless a later list has it

#### Scenario: An event cancelled while live

- **GIVEN** event E under way on the page
- **WHEN** the page's list loads again without E
- **THEN** E stays under Live & upcoming, then under Past from its end, until the visitor leaves the page

#### Scenario: An event that has moved

- **GIVEN** an upcoming event E on the page
- **WHEN** the page's list loads again with new dates for E
- **THEN** E shows once, at the new dates, whatever the past events route's list has for it

#### Scenario: The backend never answers

- **GIVEN** a call for the events list that the backend never answers
- **WHEN** 10 seconds have passed
- **THEN** every request that waited responds 502 with `no-store`, and the next request loads again

#### Scenario: Coming back within five minutes

- **GIVEN** a past list kept from before event E ended, and a new server list without E
- **WHEN** the visitor opens the page again
- **THEN** E is under Past once it has ended on their clock, and under Live & upcoming until then

#### Scenario: A page fails

- **GIVEN** the second page of the events list responds with an error
- **WHEN** the route is asked
- **THEN** it responds 502, and no partial list is kept

#### Scenario: Past events fail to load

- **GIVEN** the route fails
- **WHEN** a visitor opens `/events/all`
- **THEN** Live & upcoming works as before, the Past tab has no count, and Calendar shows the upcoming events
- **AND** under Past the page says the events couldn't load, with "Try again", which asks again

#### Scenario: Asked once

- **WHEN** a visitor opens `/events/all`, switches to Past, picks a year, opens the Calendar and comes back to the tab
- **THEN** `/api/events/past` was asked once

### Requirement: The page header

The page SHALL open with the title "Events" and a description that starts "Meetups, conferences and workshops" (LAB-3654; "office hours" became "workshops" in LAB-3714, because events are not tied to office hours). The title, the description, the toolbar and the filter row (below 1024px the pill rows) SHALL sit on white, and the events below them on the page's grey (LAB-3576, the prototype's `?head=white`). The page SHALL NOT show "Open PL Events" or another link to the PL events app on any screen size, because the event data will move to LabOS (LAB-3420).

Submitting SHALL NOT be in the header (LAB-3576). A signed-in member SHALL have one filled primary (blue) button for it in the sticky bars, so it stays on screen while the events scroll: at the end of the toolbar from 1024px, and at the end of the Filters bar below 1024px. A signed-out visitor SHALL NOT see it (any signed-in member can submit an event).

With `NEXT_PUBLIC_EVENTS_LOCAL_SUBMIT` on (LAB-3278), the button SHALL be the menu "Submissions" with an arrow (LAB-3823), with "Submit an event", which opens `/events/submit`, and "My submissions", which opens `/events/mine`, both in the same tab, by mouse, touch, Enter or Space; the header SHALL have no "My Submissions" link. Below 430px the button SHALL be a plus and the arrow, still named "Submissions" to assistive technology. With the flag off, it SHALL be "Submit an event" with a plus, which leads where the production submit link leads today, in a new tab, and there SHALL be no way to My Submissions.

The header SHALL show Share at the right of the title (LAB-3750), at every width since LAB-3823, signed out too, unless the events failed to load. Below 640px it SHALL be an icon alone, still named "Share". The embed SHALL show none of them.

#### Scenario: No link to the PL events app

- **WHEN** a visitor opens `/events/all` on a phone or a wider screen
- **THEN** the header's description starts "Meetups, conferences and workshops"
- **AND** the page shows no "Open PL Events" link

#### Scenario: Submissions stays on screen

- **GIVEN** a signed-in member on a 1440px screen
- **WHEN** they scroll the List down
- **THEN** the filled blue "Submissions" stays at the end of the stuck toolbar
- **AND** on a phone it stays at the end of the stuck Filters bar

#### Scenario: Submit an event

- **GIVEN** a build with `NEXT_PUBLIC_EVENTS_LOCAL_SUBMIT` off and a signed-in member
- **WHEN** they press "Submit an event"
- **THEN** they go to the same submit address as the current Events menu link

#### Scenario: Submit an event in LabOS

- **GIVEN** a build with `NEXT_PUBLIC_EVENTS_LOCAL_SUBMIT=true` and a signed-in member
- **WHEN** they press "Submissions"
- **THEN** a menu shows "Submit an event" and "My submissions"
- **WHEN** they press "Submit an event"
- **THEN** `/events/submit` opens in the same tab

#### Scenario: Signed-out header

- **GIVEN** a build with `NEXT_PUBLIC_EVENTS_LOCAL_SUBMIT=true` and a signed-out visitor
- **WHEN** they open `/events/all` on a phone or a wider screen
- **THEN** the page shows no "Submissions" and no "Submit an event"
- **AND** the header still has Share

### Requirement: Near you shows events in the member's city

From 1200px, the List's Live & upcoming tab SHALL show a compact "Near you" card in the side column under the side calendar, in the List's fifth column, after "You're going" (LAB-3540 section 0.1; LAB-3576). Below 1200px, where there is no side column, it SHALL be the Near you tile above the list (LAB-3823, see "Side cards are tiles below 1200px"). It SHALL show for a signed-in member only, while no city is picked; other filters SHALL NOT hide it. It SHALL NOT show on Past, in Calendar, in Map or in the embed. There SHALL be no "Browse by city" tiles or list heading above the list. The location's most specific part is used: its city, else its metro area, region or country (a location may hold no city; a city-state such as Singapore is saved as a country only).

- With upcoming events in that place: the heading "Near you in <city>", led by a pin icon (LAB-3576), with "Change", up to 3 rows, soonest first, and "All <city> events", which picks that city. A row SHALL have the team profile's date tile (month over day), the event name and the place under it, and no picture or tags. A press on a row SHALL open the event.
- With no upcoming event there: "Near you in <city>" with the pin, "Nothing coming up in <city> yet." and "Change location".
- With no location on the profile: "See events near you", "Add your location to your profile and we'll show what's coming up nearby." and "Add location".

"Add location" SHALL be a link to the member's own profile, `/members/<uid>`, where they add their location (LAB-3540 section 0.1). "Change" and "Change location" SHALL open the "Your location" dialog (LAB-3394): the profile's own Location field (place search), the line "This also updates the location on your profile.", the profile field's PLAA warning for a member with PLAA access, and Cancel and Save. Save SHALL be possible only once a place is picked and the member's current profile has loaded (a failed load SHALL say so), and SHALL write the member's profile location as the profile's Location field writes it (city; region from the place's metro area; country), keeping every other profile field. After a save the page SHALL reload its data, so Near you follows the new place. A refused save SHALL keep the dialog open with an error. Focus SHALL move into the dialog on open and back to the button that opened it on close.

#### Scenario: Member in Lisbon

- **GIVEN** a signed-in member whose profile city is Lisbon, and 4 upcoming events in Lisbon
- **WHEN** they open `/events/all` on a 1440px screen
- **THEN** the Near you card under the side calendar shows the 3 soonest Lisbon events, each with a date tile
- **AND** "All Lisbon events" picks Lisbon

#### Scenario: Member whose location has no city

- **GIVEN** a signed-in member whose profile location is the country "Slovenia", with no city, and no upcoming event there
- **WHEN** they open the page
- **THEN** the card says "Nothing coming up in Slovenia yet." with "Change location"

#### Scenario: City-state saved as a country

- **GIVEN** a signed-in member whose profile location is the country "Singapore", with no city, and an upcoming event in Singapore
- **WHEN** they open the page
- **THEN** the page shows "Near you in Singapore" with that event

#### Scenario: Member with no location

- **GIVEN** a signed-in member whose profile has no location
- **WHEN** they open `/events/all`
- **THEN** the card shows "See events near you" with "Add location"
- **AND** "Add location" links to the member's profile, `/members/<uid>`

#### Scenario: Member changes their location from Near you

- **GIVEN** a signed-in member in Lisbon with upcoming Lisbon events, and upcoming events in Berlin
- **WHEN** they press "Change" beside "Near you in Lisbon", pick Berlin and press Save
- **THEN** their profile location is Berlin
- **AND** the page shows "Near you in Berlin"

#### Scenario: Near you belongs to the List's Live & upcoming

- **GIVEN** a signed-in member in Lisbon with upcoming Lisbon events
- **WHEN** they apply the Mode filter
- **THEN** the Near you card stays
- **AND** it does not show on Past, in Calendar or in Map

#### Scenario: A chosen city replaces Near you

- **GIVEN** a signed-in member in Lisbon
- **WHEN** they pick Dubai in the City filter
- **THEN** the Dubai city header shows and Near you does not

#### Scenario: Signed out

- **WHEN** a signed-out visitor opens `/events/all`
- **THEN** the Near you card does not show

#### Scenario: Near you on a phone

- **GIVEN** a signed-in member in Lisbon with upcoming Lisbon events
- **WHEN** they open `/events/all` on a 390px screen
- **THEN** a closed "Near you" tile, with its pin, sits above the list and reads how many Lisbon events there are (LAB-3823)

### Requirement: A chosen city has a header

A city is picked with the location picker (LAB-3750; below 1024px a location pill), in the City filter or with "All <city> events" (LAB-3540 removed the Browse by city tiles; LAB-3576 added the pills). In List, a picked city SHALL have a header above the list (LAB-3540 section 5): the city's generated art with its three-letter code, "← All cities", the city's name, its event count ("3 live & upcoming events", LAB-3425), its date range and, when every event in the list shares one UTC offset, "Times in <city> time (UTC+1)" (none when the offsets differ; LAB-3418 design decision P13). Every view SHALL show only that city's events. Calendar and Map SHALL show no city header (LAB-3375): a picked city SHALL show there in the location picker and as a chip (LAB-3750), below 1024px as its location pill, on (LAB-3576). The word "Gatherings" SHALL NOT appear on the page. With event calendars on (LAB-3666, see "A view of focus areas and cities has a header"), the city header SHALL show only while the city is the one focus area or city picked, and SHALL have no Subscribe (LAB-3808): a city is subscribed to on the Calendars page.

#### Scenario: Choosing a city

- **GIVEN** upcoming events in 7 cities
- **WHEN** a visitor picks Dubai in the City filter
- **THEN** the page shows the Dubai header and only Dubai events
- **AND** with one event there, the header's count reads "1 live & upcoming event"

#### Scenario: Leaving the city

- **GIVEN** the page is scoped to Dubai
- **WHEN** the visitor presses "← All cities"
- **THEN** every city's events show again, the City filter is cleared and "All locations" is on

#### Scenario: No Subscribe on the city's header

- **GIVEN** a build with `NEXT_PUBLIC_SHOW_EVENT_CALENDARS=true` and a signed-in member
- **WHEN** they pick Berlin alone
- **THEN** the header shows Berlin with no "Subscribe" or "Subscribed", whether they subscribe to Berlin or not

### Requirement: The toolbar and filters

A toolbar, right under the page header (Polina's design, 2026-11-20; LAB-3374), SHALL show what the view shows and the view switch List · Schedule · Map (Schedule was Calendar until LAB-3665; see "The Schedule view's name and address"), offering only the views this build has (no switch while there is one). "More filters" and Share left the toolbar in LAB-3750: the first is in the filter row under it (see "The filter row"), the second in the page header (at every width since LAB-3823). In every view it SHALL start with the tabs Live & upcoming | Past, each with the number of its events that match (LAB-3418, see below; in Calendar too since LAB-3460, where the tab follows the calendar). The Live & upcoming | Past tabs SHALL be the design system's line tabs (LAB-3576): they pick which events show, so they no longer wear the view switch's look. The view switch and Week | Month in the Calendar SHALL look like the design system's enclosed tabs (LAB-3425): a grey track of short tabs with 4px between them, the active one white. The view switch's tabs SHALL be 24px tall in a 32px track, so the toolbar has one control height with its 32px buttons (LAB-3576); Week | Month's SHALL stay 26px in a 34px track. The view switch's track SHALL be darker than the page's grey; Week | Month SHALL keep the design system's track colour, on the white calendar card. All of them SHALL be tab lists to assistive technology, each tab SHALL be reachable with the keyboard and SHALL show its focus, and no tab's label SHALL wrap. The toolbar SHALL stay in view under the navbar with the filter row (below 1024px the pill rows), as one sticky block (see "The sticky head and the pill rows"). From 1024px it SHALL end with Submissions for a signed-in member (see "The page header"). The filter rail SHALL be closed when the page loads, on every screen size (LAB-3576; this reverses LAB-3540 section 0.3). The filter row's button SHALL read "More filters"; it SHALL open the rail and close it again, and its badge SHALL count the applied filters other than Focus area and City, whose own controls show them (no badge at 0). The rail SHALL have a control that closes it and "Clear All". While the rail is closed, each applied filter SHALL show as a removable chip under the sticky head, with "Clear all" after the chips, which clears every filter; from 1024px that includes Focus area and City (LAB-3750), so any pick can be undone there. Below 1024px the chips SHALL be in the sticky head instead (LAB-3823, see "Applied filters stay in view below 1024px"). The filters SHALL be, in this order (LAB-3540 section 0.4): search (event name, host, city, focus area name or topic), Focus area (the four focus areas in the events portal's order, by name; the address keeps the code, `focus=FA4`; the events portal's links, which events.os.pl.xyz redirects here, carry `focusArea=FA4` instead: `/events/all` SHALL answer such an address with a redirect to itself, the codes merged into `focus` and every other param, the UTM params included, kept), Host (any of the event's hosts), City, Topic (every other tag; LAB-3404), Mode (In person, Online, Hybrid; LAB-3370), Access type (RSVP, Paid, Invite only; the address keeps `access=Free` for RSVP, so links and embeds made before LAB-3407 still work), and last Show: "Events I'm going to" (signed-in members only) and "Featured events" (LAB-3339). Topic and Host SHALL have a search box. A Topic or Host list with more than 5 values SHALL have "Show all (N)" and "Show less". On Live & upcoming both SHALL start with every value; on Past, Host SHALL start with 5 values and Topic with every value (LAB-3552). A tab switch SHALL start the Host list again as that tab starts it and SHALL keep the picked hosts. A picked value SHALL stay in the list when it collapses. Values within one filter SHALL match any (OR); different filters SHALL all apply (AND). A filter list with fewer than 2 values in the loaded events SHALL NOT show, unless it is applied; so Access type, Focus area, Topic and Host stay hidden while the events carry no details. "Featured events" SHALL NOT show when no event of the tab on show is featured, unless it is applied; it counts as one filter, shows a chip and goes into an Embed link. Filters and the view SHALL be kept in the page address, so a copied link reopens the same view and filters, and switching view SHALL keep the filters. On phones and tablets (below 1024px) the filters SHALL open as a bottom sheet from the Filters bar's button, whose count follows the same rule as "More filters".

#### Scenario: The rail starts open on desktop

The name is kept from LAB-3540; since LAB-3576 the rail starts closed.

- **WHEN** a visitor opens `/events/all` on desktop
- **THEN** the filter rail is closed and the filter row shows "More filters" at its far right
- **AND** "More filters" opens it, and a second press closes it

#### Scenario: More filters counts what the pills don't show

- **GIVEN** `/events/all?focus=FA4&city=Lisbon&mode=Online`
- **WHEN** the page loads
- **THEN** "More filters" shows 1, the chips are "Neurotech", "Lisbon" and "Online", the Neurotech pill is on and the location picker reads "Lisbon"
- **AND** on a phone "Filters" shows 1, the chips are the same three in the sticky head (LAB-3823), and the Neurotech and Lisbon pills are on

#### Scenario: Clear all undoes a focus area alone (LAB-3750)

- **GIVEN** the Schedule on a 1440px screen with no filter
- **WHEN** the visitor picks "Neurotech"
- **THEN** a "Neurotech" chip and "Clear all" show, and "Clear all" clears the pick and keeps the Schedule

#### Scenario: Filter survives a view switch

- **GIVEN** the Mode filter set to Online
- **WHEN** the visitor switches from List to Calendar
- **THEN** the calendar shows only online events and the Mode chip stays

#### Scenario: Removing a chip

- **GIVEN** the rail is closed with the chips "Lisbon", "Hybrid" and "Protocol Labs"
- **WHEN** the visitor removes "Protocol Labs"
- **THEN** every hybrid event in Lisbon shows, and "More filters" reads 1

#### Scenario: Filter by host

- **GIVEN** upcoming events hosted by Protocol Labs and by Filecoin Foundation
- **WHEN** the visitor picks Host "Protocol Labs"
- **THEN** only the events Protocol Labs hosts or co-hosts show, with a "Protocol Labs" chip

#### Scenario: Long host list on Past

- **GIVEN** 12 hosts in the past events
- **WHEN** the visitor opens the rail on Past
- **THEN** the Host list shows 5 hosts and "Show all (12)"
- **AND** "Show all (12)" shows all 12 hosts and "Show less", and "Show less" shows 5 again with the picked hosts still ticked

#### Scenario: Filter by focus area

- **GIVEN** upcoming events tagged `FA3` and `FA4`
- **WHEN** the visitor picks Focus area "Neurotech"
- **THEN** only the events tagged `FA4` show, the "Neurotech" pill is pressed, and the address has `focus=FA4`

#### Scenario: Events portal focus area link

- **GIVEN** the link `events.os.pl.xyz/list?year=2026&focusArea=FA1&utm_source=plrd`
- **WHEN** a visitor opens it
- **THEN** the page opens at `/events/all?year=2026&utm_source=plrd&focus=FA1`, the year kept but meaning nothing there, on Live & upcoming, with only the events tagged `FA1` and the "Digital Human Rights" pill pressed

#### Scenario: No details yet

- **GIVEN** upcoming events whose access, tags and hosts are all empty
- **WHEN** the visitor opens the rail
- **THEN** it shows no Access type, Focus area, Topic or Host section

#### Scenario: Events I'm going to

- **GIVEN** a signed-in member going to 2 upcoming events
- **WHEN** they turn on "Events I'm going to"
- **THEN** the page shows those 2 events only

#### Scenario: Featured events

- **GIVEN** one featured event and two that are not
- **WHEN** the visitor turns on "Featured events"
- **THEN** only the featured event shows

#### Scenario: No event is featured

- **GIVEN** no event of the tab on show is featured
- **WHEN** the visitor opens the filter rail
- **THEN** there is no "Featured events" switch

#### Scenario: Nothing matches

- **GIVEN** filters that match no event
- **WHEN** the view loads
- **THEN** it says "No live or upcoming events match" and offers "Show all events", which clears every filter and keeps the view and an open event

#### Scenario: Events fail to load

- **GIVEN** the upcoming events request fails
- **WHEN** a visitor opens `/events/all`
- **THEN** the header stays, and the page says the events couldn't load, with "Try again"

### Requirement: The focus area pills and colours

Under the toolbar, in List, Calendar and Map, pills SHALL show all four focus areas, below 1024px after an "All focus areas" pill (from 1024px there is none, LAB-3750: nothing picked already means all), in the events portal's order (FA1 to FA4), each with its colour dot, name and count in the tab on show (LAB-3540 section 1, the prototype of 2026-12-04). A focus area with no events in the tab on show SHALL keep its pill, with the count 0 (LAB-3550): there are only four. A pick of only such areas SHALL show the tab's empty state. The pills SHALL be part of the sticky head: from 1024px in the one filter row (see "The filter row"), below it in a row of their own with the location pills under them (see "The sticky head and the pill rows", LAB-3576). In the filter row a picked area SHALL wear a light tint and border of its own colour with dark text; below 1024px a picked pill SHALL have the brand fill. The pills SHALL be the Focus area filter: a press SHALL add or remove that area in `?focus=`, more than one can be on, and "All focus areas", where it shows, SHALL clear them. The rail's Focus area section SHALL keep its own rule: the values with events, and any picked value. In Calendar the tab follows the month or week on show (LAB-3460): on a past one, the pills and the rail's Focus area section SHALL show the areas and counts of every past event, and on any other one those of the live and upcoming events (LAB-3540 QA). The rail's other filters SHALL keep the live and upcoming events in Calendar, as before. A pill SHALL tell assistive technology whether it is on. The embed SHALL have no pills.

Each focus area SHALL have a colour (LAB-3540 section 2): Digital Human Rights `#e8890c`, Economies & Governance `#0a9952`, AI & Robotics `#7b4dff`, Neurotech `#e0457b`; an event with no focus area SHALL be grey `#8897ae`. These are page constants, not design system tokens. An event with more than one area SHALL take the colour of the first area the page is filtered to, else its own first area. Month bars SHALL have a 12% wash of the colour and, on the bar where the event starts, a left border in the colour. Week cards SHALL have a 10% wash on white. Map event pins and the rows under the map SHALL have a colour dot.

#### Scenario: A focus area with no events (LAB-3550)

- **GIVEN** Live & upcoming has events in AI & Robotics and Neurotech only
- **WHEN** the visitor opens All Events, and then Past, which has no events
- **THEN** the pills show "Digital Human Rights 0", "Economies & Governance 0", and AI & Robotics and Neurotech with their counts; on Past all four show at 0
- **AND** a press on "Economies & Governance" alone shows "No live or upcoming events match", with the pill on

#### Scenario: A shared link with a focus area that has no events (LAB-3550)

- **WHEN** the visitor opens `/events/all?focus=FA1|FA4` and no event has FA1
- **THEN** the "Digital Human Rights" and "Neurotech" pills are on, and the Neurotech events show

#### Scenario: Pick two focus areas

- **GIVEN** upcoming events tagged AI & Robotics and Neurotech
- **WHEN** the visitor presses "Neurotech" and then "AI & Robotics"
- **THEN** the events of both show, the address has `focus=FA3|FA4`, and the rail shows both checked
- **AND** "Clear all", or on a phone "All focus areas", clears them

#### Scenario: A past Calendar month has the past areas

- **GIVEN** live events tagged Digital Human Rights and past events tagged AI & Robotics
- **WHEN** the visitor steps the Calendar to a month that ended before today
- **THEN** Past is selected, and the pills and the rail's Focus area offer AI & Robotics with its past count
- **AND** stepping back to this month offers Digital Human Rights again

#### Scenario: A filtered area colours a two-area event

- **GIVEN** an event tagged AI & Robotics and Neurotech
- **WHEN** the visitor opens Month with `focus=FA4`
- **THEN** its bar is Neurotech's colour
- **AND** with no focus filter it is AI & Robotics's colour

#### Scenario: The pills stay in view (LAB-3550)

- **WHEN** the visitor scrolls the List on desktop
- **THEN** the toolbar and the filter row stay under the navbar, and the date labels and the side calendar stick under them
- **AND** on a phone the pill rows and the Filters bar stay under the navbar until the visitor scrolls down (see "The sticky head and the pill rows")

### Requirement: Focus tags and covers on cards

A List card SHALL show each of the event's focus areas as a tag with its colour dot under the title, the filtered areas first (LAB-3540 section 3). An event with no focus area SHALL have no tag row. An event with no photo SHALL show a generated cover in place of the grey placeholder, on List cards, Week cards across days and map pins (LAB-3540 section 4). The cover SHALL be the 3D-shape cover of the prototype's `CoverArt` (LAB-3576, the directory banners' style): a two-stop wash, three blurred blobs, one big figure with depth and a lit face, cropped by the edges, and a fine grain on top. The figure SHALL be one of five: an arch, a ring, a four-leaf, a quarter swoosh, or a single cube seen from its corner, pushed into the bottom-right corner. Its colours SHALL be tone on tone from the event's lead focus area (deep, mid and light: AI & Robotics `#5a1dff` `#8b7bff` `#d6c9ff`; Neurotech `#e0457b` `#ff6f9e` `#ffd0e0`; Economies & Governance `#0a9952` `#36d6a6` `#bff8df`; Digital Human Rights `#e8890c` `#ff9b4a` `#ffe2b0`), else one of the banners' brand blue and green sets. The event's uid SHALL seed the figure, its place, turn and size, the wash angle and the colour set, so the cover is the same on every visit and neighbours differ. The same cover SHALL fill a square thumbnail and a wide crop. A chosen city's header SHALL keep its LAB-3540 art. Pictures SHALL have no outline. The card SHALL have 24px padding and gaps (section 7). The event drawer that the All Events page and its embed open SHALL show the same cover as its thumbnail. Other pages share the drawer: on them, an event with no picture SHALL still have no thumbnail.

#### Scenario: A stable cover

- **GIVEN** an event with no photo
- **WHEN** the visitor opens the List twice
- **THEN** the card shows the same generated cover both times

#### Scenario: Every figure, including the cube

- **GIVEN** enough events with no photo that their uids pick all five figures
- **WHEN** the visitor opens the List
- **THEN** each card shows one of the arch, ring, four-leaf, quarter swoosh or the corner cube, in its focus area's hues

#### Scenario: A cover in a Neurotech event's hues

- **GIVEN** an event with no photo tagged Neurotech only
- **WHEN** the visitor opens the List
- **THEN** its cover's wash, blobs and figure are pinks from `#e0457b` to `#ffd0e0`, with no violet shape

### Requirement: Share copies a link to the view

The page header SHALL show one "Share" by the title at every width (from 1024px since LAB-3750, below it since LAB-3823; until then the toolbar did), styled like the Filters button (LAB-3540 section 0.2). Below 640px it SHALL be an icon alone with a 44px press area on touch screens, still named "Share". A calendar's page SHALL show Share at every width. A press SHALL open the menu "Share this view" with "Copy link" and "Embed on a website". Between the title and the items (Polina's design, LAB-3569) a line in grey text SHALL say what the link opens, with the view and the first filter in dark text: "Opens the List view." with no filter, "Opens the List view, filtered to Economies & Governance." with one, and with more "Opens the List view, filtered to Economies & Governance" and a grey "+N" badge counting the other filters, with no period. The view SHALL be the one on show ("List view", "Schedule view", "Map view"); the filters SHALL be every applied filter, in the applied-filter chips' order and words, focus area and city included. The first filter and its badge SHALL wrap to the next line together. The badge SHALL read "and N more filters" ("and 1 more filter") to a screen reader, and the line SHALL describe the menu. "Copy link" SHALL copy `<origin>/events/all` with the same `view`, `cal`, `when`, `year` and filters as the Embed link, and the calendar's `month` in Calendar, and `going=true` when "Events I'm going to" is on; it SHALL NOT carry the open event. Only a signed-in member can turn on "Events I'm going to". A signed-out visitor who opens a link with `going=true` SHALL see no event ("No live or upcoming events match"), with the "Events I'm going to" chip to remove, as before LAB-3540. After sign-in, the same link SHALL show their own events. It SHALL read "Link copied" for 2 seconds and keep the menu open. Signed-out visitors SHALL get the same link. "Embed on a website" SHALL close the menu and open the Embed dialog. When the dialog closes, focus SHALL go back to Share. Escape and a press outside SHALL close the menu. Copy link records no analytics event.

#### Scenario: Share on a phone

- **WHEN** a visitor opens All Events on a 390px screen
- **THEN** Share shows once, as an icon at the right of the title, and opens the same menu

#### Scenario: What the link opens

- **GIVEN** the List with the focus areas Economies & Governance and Neurotech and the mode Hybrid
- **WHEN** the visitor presses Share
- **THEN** the menu says "Opens the List view, filtered to Economies & Governance" with a "+2" badge, under "Share this view"

#### Scenario: Copy a filtered Schedule

- **GIVEN** the Month schedule on January 2031 with `focus=FA3` and an open event
- **WHEN** the visitor presses Share and then Copy link
- **THEN** the clipboard has `<origin>/events/all?view=schedule&cal=month&focus=FA3&month=2031-01`
- **AND** the item reads "Link copied"

### Requirement: Live & upcoming and Past

In every view the toolbar SHALL start with the tabs "Live & upcoming" and "Past" (LAB-3418, Polina's design on LAB-3424; Calendar since LAB-3460), as the design system's line tabs (LAB-3576): the selected one in brand blue with a 2px brand underline on the toolbar's hairline, each with its count in the design system's badge, which turns brand on the selected tab. Live & upcoming SHALL be the default; `?when=past` in the address SHALL open Past, and a link with it SHALL show Past from its first paint, in the page and in the embed: the server's HTML SHALL have Past's tab, view, filters and loading state, with no past event in it, and SHALL open no drawer. The server's HTML of any other address, the Calendar's too, SHALL be the plain page's. `when` is not a filter: it SHALL NOT count as one, show a chip or be cleared with the filters, and it SHALL mean nothing in Calendar, where the tab follows the calendar instead and is never written to the address; List and Map go by the address's `when` again, and only by it: in List the unfolded past above Today SHALL NOT select Past, wherever the page is scrolled. Both counts SHALL follow the filters, whichever tab is on. Until past events have loaded, and when they fail to, Past SHALL have no count, and its tab SHALL keep the room of a three-digit one, so the tabs are as wide after a failure as before. With its count, the tab SHALL have the same padding as the other, the first starting on the content edge, and on phones the label and the count SHALL be centred in it. Switching tabs SHALL change only what is under the toolbar: the toolbar's controls SHALL NOT move, nor when the count comes, except by the count's own difference from the room kept for it. The filters' options and their counts SHALL come from the events of the tab on show. Below 640px the tabs SHALL fill the row in equal halves, and their labels SHALL NOT wrap; the year and Embed SHALL be on the row under them, on every tab. In List and Map, Back and Forward SHALL bring back the tab of that address, and a tab chosen after them SHALL be in the address again.

In Calendar (LAB-3460, Polina's prototype of 2026-11-26) the selected tab SHALL follow the month or week on show: one that ended before today SHALL select Past, any other Live & upcoming, as the visitor steps back and forth, picks a month, or opens a link with `month=`. A press on Past SHALL move the calendar to the latest past event that matches, capped at the last month (in Month) or week (in Week) that ended before today, so the period it lands on is wholly past; a press on Live & upcoming SHALL move it to today. A press on the tab already selected SHALL move it too. Both counts SHALL be the List's: every year's past events under the filters, with no year. Before past events have loaded, and when they fail to, a press on Past SHALL land on the last month or week that ended before today (or on the latest past event the page already knows); the calendar SHALL NOT move when they come. A press SHALL ask for nothing. Only a press that switches the tab SHALL be recorded (`events-when-changed` with `view` = `calendar`); stepping, a month picked, or a press on the tab already selected SHALL record nothing. When the filters leave the Calendar with nothing to show (its empty state), Live & upcoming SHALL be selected, and a press on either tab SHALL move and record nothing. Calendar SHALL show no year dropdown: its month picker jumps years, and Embed alone is on the row under the tabs on phones. Back and Forward SHALL bring back the month of that address, and the tab follows it (see the Calendar view).

#### Scenario: Switch to Past

- **GIVEN** 4 live and upcoming events and 577 past ones
- **WHEN** a visitor opens `/events/all` and presses "Past 577"
- **THEN** the past events show, the address has `when=past`, and the toolbar has not moved

#### Scenario: A link to Past

- **GIVEN** `/events/all?when=past&year=2025&view=map&city=Paris`, or the embed with the same query
- **WHEN** a visitor opens it on a slow connection
- **THEN** the first thing painted is Past loading, with Map selected and the city's chip on the page, and never Live & upcoming
- **AND** the server has loaded no past event for it

#### Scenario: The count does not come

- **WHEN** past events fail to load
- **THEN** the tabs are as wide as while they were loading

#### Scenario: Counts follow the filters

- **GIVEN** no upcoming and 2 past events in Paris
- **WHEN** the visitor filters by Paris
- **THEN** the tabs read "Live & upcoming 0" and "Past 2"

#### Scenario: Clearing the filters keeps Past

- **GIVEN** `/events/all?when=past&mode=Online`
- **WHEN** the visitor presses "Show all events" or "Clear all"
- **THEN** every past event shows, and the address still has `when=past`

#### Scenario: Past, Back, Past

- **GIVEN** a visitor who pressed Past, then Back
- **WHEN** they press Past again
- **THEN** the address has `when=past`

#### Scenario: Calendar's tab follows the month on show

- **GIVEN** `/events/all?when=past&view=calendar&cal=month` on November 25, with 3 live and upcoming and 4 past events
- **WHEN** the visitor opens it
- **THEN** the tabs read "Live & upcoming 3" and "Past 4", Live & upcoming is selected, and there is no year dropdown
- **AND** after "Previous month", October shows and Past is selected; after "Next month", Live & upcoming again

#### Scenario: A press on Past in Calendar

- **GIVEN** the Calendar in Month on November 25, with the latest past event on November 12
- **WHEN** the visitor presses Past
- **THEN** October shows, the last month wholly past, and Past is selected
- **AND** in Week the week of November 12 shows
- **AND** after two steps back, a second press on Past shows October again, and Live & upcoming shows November

#### Scenario: A press on Past before past events have loaded

- **GIVEN** the Calendar in Month on November 25, while past events load
- **WHEN** the visitor presses Past, which has no count
- **THEN** October shows with Past selected, and stays when past events come

### Requirement: The Past list

Past SHALL list ended events newest first, by first day and then by start, each under its first day (LAB-3418). A date outside the current year SHALL carry its year ("Nov 12, 2025"), in the list, the city header, the map and its lists. Past SHALL have no Near you card. A chosen city SHALL keep its header, with "N past events", their span ("Dec 30, 2025 – Jan 3, 2026" over New Year) and their time zone when they all share one. A card SHALL read "N went" in place of "N going", and "Went" in place of the viewer's "Going", and SHALL have no access note and no Live pill; an event that hides its attendance SHALL show no count. On a Past List card, for a signed-in member, the faces and "N went" SHALL be one press that opens the drawer on who went ("N went to <event>", with "Back to event"), not on the event (P1, Polina's design on LAB-3424); the rest of the card SHALL open the event. Signed out and in the embed they SHALL stay part of the card. Live & upcoming cards SHALL keep their faces part of the card. Map SHALL show past events with the same pins and lists, newest first, and "you went". With no match Past SHALL say "No past events match" and "Try another search or filter, or see every past event.", with "Show all events".

The events the viewer went to SHALL be those of `GET /v1/members/:uid/events?group=past`, 50 a call, every page, and those they were going to that have just ended. They SHALL be asked for a signed-in member only, once Past is shown or "Events I'm going to" is on, and never in the embed. "Events I'm going to" SHALL narrow Past to them, and both counts SHALL follow it on either tab. On Past (List and Map) the filter SHALL read "Events I went to", in the rail with its count and on its chip (P14); the address SHALL keep `going=true`, and Live & upcoming and Calendar SHALL read "Events I'm going to". A change of the viewer's answer SHALL NOT move a past event's count.

#### Scenario: Who went from a Past card

- **GIVEN** a signed-in member on Past, and a card reading "12 went"
- **WHEN** they press its faces or "12 went"
- **THEN** the drawer opens on "12 went to <event>"; "Back to event" shows the event

#### Scenario: Events I went to

- **GIVEN** a signed-in member on Past with `going=true`
- **WHEN** they open Filters
- **THEN** the toggle reads "Events I went to (2)", and the chip "Events I went to"; on Live & upcoming both read "Events I'm going to"

#### Scenario: Newest first across a year

- **GIVEN** today is November 25, 2030, and past events on November 12, 2030, January 2, 2030, and December 30, 2029 to January 3, 2030
- **WHEN** a visitor opens Past
- **THEN** they are listed under "Nov 12", "Jan 2" and "Dec 30, 2029", in that order

#### Scenario: The viewer went

- **GIVEN** a signed-in member who went to event A
- **WHEN** they open Past
- **THEN** A's card reads "Went"
- **AND** a signed-out visitor's browser asks for no member's events

#### Scenario: A city's past events

- **GIVEN** 2 past events in Paris
- **WHEN** a visitor opens `/events/all?when=past&city=Paris`
- **THEN** the header reads "2 past events", their span and Paris's time zone

#### Scenario: No past event matches

- **GIVEN** a search no past event matches
- **WHEN** the visitor is on Past
- **THEN** it says "No past events match", and "Show all events" clears the filters, picks "All years" and stays on Past, so it always leads to a list when there are past events

### Requirement: Past's year

When past events span more than one year, Past SHALL show a dropdown right after the tabs, in List and Map (LAB-3418, Polina's design on LAB-3424): "Most recent", "All years", then each year with a past event, newest first, whatever the filters. An event's year SHALL be that of its first day. `?year=2025` SHALL narrow the List, the Map, the Past count, the city header, the drawer's previous and next, and the embed. The filters' options and their counts SHALL be those of that year; a value already picked SHALL stay listed when the year has none of it. The year is not a filter: it SHALL NOT count as one or be cleared by "Clear all"; "Show all events" SHALL set it to `all`. It SHALL mean nothing on Live & upcoming and in Calendar, stay in the address there, and apply again on Past. "Most recent" SHALL be the default, with no `year` in the address (LAB-3540 section 8): the List and the Map SHALL show the 10 newest matching past events, and under the List "Show all N past events" SHALL open "All years" when more match. The Past count and the city header SHALL count every match. "All years" SHALL be `year=all`. A link to Past made before LAB-3540, with no `year`, SHALL open on "Most recent". A value that is not 4 digits or `all` SHALL be ignored. A year with no past event SHALL show Past's empty state, and be listed in the dropdown while it is the one picked. Picking a year SHALL ask for nothing. In List, picking a year, "Most recent" or "All years" while the list is scrolled SHALL take the visitor to its top, under the bars that stay in view, at once and with no scroll animation; with the top of the list in view, on the Map, and on Back and Forward the page SHALL NOT scroll. The dropdown's menu SHALL open from its left edge, clear of the tabs. The dropdown SHALL look like the Filters button, have the name "Year: <choice>" and show its focus.

#### Scenario: Pick a year

- **GIVEN** past events in 2026 and 2025
- **WHEN** the visitor picks 2025
- **THEN** only the events whose first day is in 2025 show, the Past count is theirs, and the address has `year=2025`

#### Scenario: Pick a year far down the list

- **GIVEN** a visitor who has scrolled 100 events down Past
- **WHEN** they pick 2025
- **THEN** 2025's newest day is the first under the toolbar

#### Scenario: An event over New Year

- **GIVEN** a past event from December 30, 2029 to January 3, 2030
- **WHEN** the visitor opens `?when=past&year=2029`
- **THEN** it is listed
- **AND** it is not under `year=2030`

#### Scenario: One year only

- **GIVEN** every past event is of 2026
- **WHEN** the visitor opens Past
- **THEN** there is no year dropdown

#### Scenario: The filters don't narrow the years

- **GIVEN** past events in 2026 and 2025, and a search that matches none of 2025
- **WHEN** the visitor opens the dropdown on `year=2025`
- **THEN** it lists Most recent, All years, 2026 and 2025, and reads 2025
- **AND** "Clear all" keeps the year

#### Scenario: An invalid year and an empty one

- **WHEN** the visitor opens `?when=past&year=20255`
- **THEN** the 10 newest past events show and the dropdown reads "Most recent"
- **AND** `?when=past&year=1999` shows "No past events match", with 1999 picked

#### Scenario: A year with no event leads out

- **GIVEN** `?when=past&year=2019`, with no past event in 2019 and no filter
- **WHEN** the visitor presses "Show all events"
- **THEN** every past event shows and the address has `year=all`

#### Scenario: Most recent

- **GIVEN** 12 past events
- **WHEN** the visitor opens Past
- **THEN** the 10 newest show, the Past count reads 12, and "Show all 12 past events" shows under the list
- **AND** a press on it shows all 12 and the address has `year=all`

#### Scenario: The filters' options are the year's

- **GIVEN** past events in Paris in 2025 and in Lisbon in 2026 only
- **WHEN** the visitor picks 2025
- **THEN** City lists Paris and not Lisbon, unless Lisbon was already picked

#### Scenario: Calendar ignores the year

- **WHEN** the visitor opens `?when=past&year=2025&view=calendar`
- **THEN** the Calendar shows the events of every year

### Requirement: The List view

The List view SHALL be the default. On Live & upcoming it SHALL group events by start day, soonest first. Each day SHALL have a date label (for example "Dec 3 / Thursday"), at the size of a card's time line, that stays in view while its events scroll. From 1200px the side column SHALL be 320px wide, 24px from the cards, which SHALL take the rest (LAB-3576); below 1200px there is no side calendar and the cards SHALL fill the width (LAB-3425). The side calendar SHALL show one month, Monday first, with "‹ ›" to step months, today marked, and each day of the list as a button. A press on a day SHALL scroll the list to it. The day at the top of the list SHALL be marked as current, and the month SHALL follow the list as it scrolls. Under the month it SHALL say "N days with events this month". It SHALL stay in view under the sticky head, scrolling on its own when its cards are taller than the screen, with the side column's cards under it, in this order: "You're going" (or "You went"), "Your calendars" (with event calendars on, LAB-3666), Near you, "Who hosts" (LAB-3576), and SHALL NOT show in the embed. Below 1200px "You're going", "Your calendars" and Near you SHALL be tiles above the list instead (LAB-3823), and "Who hosts" SHALL NOT show; a link with `?event=<uid>` SHALL still scroll to the event's card in the list, not to its row in those tiles. The loading state SHALL have the same width, and its dates SHALL be as tall as the list's, on phones too. Each card SHALL show: the start time in the event's time zone with its UTC offset, and "Day n of m" for a multi-day event, where n SHALL always be from 1 to m, also when the viewer's day is already past the event's last day; the title; its focus area tags; the host when known; the place ("Online" for an online event, the city with "also online" for a hybrid one); the going count with up to 3 faces when the event shows attendance; and the picture, or the generated cover. Its photos (the picture, the hosts' and the faces) SHALL load only near the screen, in room kept for them, as they SHALL on Week cards and the map's lists (LAB-3418). On phones the date SHALL sit above its cards.

#### Scenario: Multi-day event

- **GIVEN** an event on Dec 3–4 starting 9:00 in Asia/Kolkata
- **WHEN** the visitor opens the List view
- **THEN** its card under Dec 3 reads "9:00 AM UTC+5:30 · Day 1 of 2"

#### Scenario: The viewer's day is past the last day

- **GIVEN** an event on Dec 3–4 in New York that is still on there, and a viewer in Tokyo, where it is already Dec 5
- **WHEN** the visitor opens the List view
- **THEN** its card reads "Day 2 of 2", never "Day 3 of 2"

#### Scenario: The list beside the side calendar

- **GIVEN** a 1440px screen
- **WHEN** the visitor opens the List view and presses Dec 10 in the side calendar
- **THEN** the list scrolls to Dec 10 and the calendar marks it
- **AND** on a 1024px screen there is no side calendar and the cards fill the width

#### Scenario: Online event

- **GIVEN** an online event
- **THEN** its card's place reads "Online"

### Requirement: An event under way reads Live

On the All Events page and in its embed, a green "Live" pill SHALL start the time line of a List card while the event is under way (LAB-3425, Polina's design on LAB-3424). An event that lasts 24 hours or less SHALL be live from its start until it ends, also when it crosses midnight. A longer event SHALL be live on every day of its span: from midnight of its first day, in its own time zone, until it ends; where the browser does not know that zone, from its start. An event that has ended SHALL NOT be live. The viewer's time zone SHALL NOT matter. The pill SHALL be in the server's HTML, and SHALL appear and go within a minute of the event's start and end while the page stays open, with no reload; at its end the event moves to Past (LAB-3418). On a narrow card the time SHALL wrap beside the pill and stay whole. Calendar and Map SHALL show no Live pill. Its text SHALL be the success green one step darker on the design system's ramp (green-800, #046a37) on the unchanged green tint, so it reads at 4.5:1 or more (6.1:1 on a white card; P5). The earlier green-600 #0a9952 read at 3.4:1.

#### Scenario: Event longer than 24 hours

- **GIVEN** an event on Dec 3–5 in Asia/Kolkata, 9:00 AM to 6:00 PM
- **WHEN** it is 1:00 AM on Dec 3, or any time on Dec 4, in Kolkata
- **THEN** its card reads Live
- **AND** from 6:00 PM on Dec 5 there it does not

#### Scenario: Event of 24 hours or less

- **GIVEN** an event on Dec 3, 6:00–9:00 PM in New York, and a viewer in Tokyo
- **WHEN** it is 7:00 PM in New York, already Dec 4 in Tokyo
- **THEN** the event's card reads Live
- **AND** at 5:59 PM and at 9:00 PM in New York it does not

#### Scenario: Evening event that ends after midnight

- **GIVEN** an event from 10:00 PM on Dec 3 to 1:00 AM on Dec 4 in New York
- **WHEN** it is 9:00 AM on Dec 3 in New York
- **THEN** its card does not read Live
- **AND** from 10:00 PM until 1:00 AM it does

#### Scenario: The page stays open

- **GIVEN** the List view open at 5:58 PM, with an event that starts at 6:00 PM
- **WHEN** it is 6:00 PM
- **THEN** the event's card shows the Live pill with no reload

### Requirement: The Calendar view

The Calendar view SHALL have Week and Month. Month SHALL be the default on screens 960px wide and wider, and Week below 960px (LAB-3353). A mode the visitor picks SHALL be kept in the address (`cal=week` or `cal=month`) and SHALL win over the screen width. Weeks SHALL start on Monday, and every event SHALL sit on its days in its own time zone. In Week and in Month, every day before today SHALL be greyed, today marked. Week SHALL show one column per day of the week. An event that runs several days SHALL be one card across its days. One-day events SHALL stack in their day's column, earliest first, each card showing title, its first topic with "+n" for the rest when it has topics, its start and end time ("6:00 PM – 9:00 PM"), and the place and zone in the event's time zone ("Lisbon · UTC+0", "Lisbon · also online · UTC+0", "Online · UTC+0"). A Week card SHALL show up to 3 faces and "N going" when the event shows attendance and someone is going. A week with no matching event SHALL say "Nothing this week." On phones the cards SHALL stack by day, and empty days SHALL be skipped. Month SHALL show the month grid with a bar per event per week. Pressing a day number in Month SHALL open that week in Week, and switching to Month SHALL show the month of the week in view. Previous and next controls SHALL move by one week or one month, and "Today" SHALL return to the current week or month. Past days SHALL show the events that have ended, under the same filters, as soon as past events have loaded (LAB-3418); a Week card of one reads "N went", and "Went" when the page knows the viewer went. In the embed, Calendar SHALL show the live and upcoming events only, as before. With no live, upcoming or past match the view SHALL show the empty state. The calendar SHALL open on the linked event's week, else the chosen city's first event, else today's week or month, even when that week or month has no event. It SHALL NOT move when the event it opened on ends, nor, once the visitor has moved it, when a linked past event comes (LAB-3418).

Beside Today and the previous / next controls, a pill with the month on show ("November 2026"; in Week, the month of the week's day the calendar moves from) SHALL open a month picker (LAB-3460, Polina's prototype of 2026-11-26): a compact popover of one year, "‹ 2026 ›", over its twelve months ("Jan" … "Dec") in three columns, the month on show filled, this month in brand text, and a dot under each month that has an event that matches; the dots of past months come with past events. Picking a month SHALL show it in Month, and in Week the week of that month's first matching event, else of its 1st; the popover SHALL then close. The popover SHALL reopen on the calendar's year. It SHALL open and close with the keyboard, Escape and a press outside SHALL close it, and focus SHALL go back to the pill. The pill's name SHALL be "<Month YYYY>: go to a month" and the popover's "Go to a month"; a month with events SHALL read "<Month YYYY> has events". In Month the month SHALL no longer be a visible heading beside the switch: the pill says it, and the heading stays for screen readers. In Week the week's range SHALL stay the heading. Today SHALL be 32px tall, as the pill and the steppers, and the four SHALL share one centre line (LAB-3660). Once the visitor moves the calendar (a step, Today, a picked month, a tab press, a day number), the month on show SHALL be kept in the address as `month=YYYY-MM`, in place, adding no step to Back; opening the Calendar SHALL NOT write it. A link with `view=calendar&month=YYYY-MM` SHALL open that month, over the linked event and the chosen city, and in Week its first matching event's week, or today's in this month; until the visitor moves it, Week SHALL move to that first event when past events come after it opened, and a linked past event that comes later SHALL NOT move it. Back and Forward SHALL take the calendar to the month of that address, and to where the Calendar opens when it has none, and write nothing. A city chosen, changed or cleared after a move SHALL drop the month: the calendar opens on that city's first event, else today, and `month` leaves the address (the entry before keeps it for Back). Other filters SHALL keep the month. This differs from the prototype, where the month stays. A `month` that is not a year from 1000, a dash and a month from 01 to 12 SHALL be ignored. `month` SHALL mean nothing in List and Map, and stay in the address there. In the embed, the calendar SHALL have the same picker. The Embed link SHALL NOT carry `month`: an embed opens on today (it shows no past events), whatever the page showed.

#### Scenario: Pick a month

- **GIVEN** the Calendar in Month on November 2030
- **WHEN** the visitor opens "November 2030", presses "Previous year" and picks Dec
- **THEN** December 2029 shows, the popover is closed, Past is selected, and the address has `month=2029-12`

#### Scenario: Back to another month

- **GIVEN** the Calendar on December 2030 with `month=2030-12`, after an entry with `month=2030-10`
- **WHEN** the visitor presses Back
- **THEN** October 2030 shows with Past selected, and the address keeps `month=2030-10`

#### Scenario: A city after a move

- **GIVEN** the Calendar moved to December 2030, and Paris's only event on March 5, 2031
- **WHEN** the visitor picks Paris in Filters
- **THEN** March 2031 shows, and the address has no `month`

#### Scenario: No month in an Embed link

- **GIVEN** the Calendar moved to December 2030
- **WHEN** the visitor presses Embed
- **THEN** the link is `/events/embed?view=schedule&cal=month`, with no `month`

#### Scenario: A link to a month

- **GIVEN** `/events/all?view=calendar&cal=month&month=2030-01`
- **WHEN** a visitor opens it on November 25, 2030
- **THEN** January 2030 shows, with Past selected
- **AND** with `month=2030-13` the calendar opens on November 2030

#### Scenario: Day number opens its week

- **GIVEN** the Month view of December
- **WHEN** the visitor presses 10
- **THEN** the Week view opens on the week that holds December 10

#### Scenario: Quiet week

- **GIVEN** a week with no matching event
- **WHEN** the visitor moves to it in Week
- **THEN** the board says "Nothing this week." and "Next week" still moves on

#### Scenario: Event across days

- **GIVEN** an event from Monday to Wednesday
- **WHEN** the visitor opens that week
- **THEN** the event shows as one card spanning Monday to Wednesday

#### Scenario: Default mode by screen width

- **GIVEN** a visitor opens `/events/all?view=calendar` with no `cal`
- **WHEN** the screen is 1280px wide
- **THEN** Month opens on the current month
- **AND** on a 390px phone, Week opens on the current week

#### Scenario: Past days

- **GIVEN** events in October of last year
- **WHEN** the visitor opens the Calendar in Month and steps back to that month
- **THEN** its days show those events, and nothing more was asked for

#### Scenario: A linked past event comes late

- **GIVEN** `?view=calendar&event=<a past event>`, before past events have loaded
- **WHEN** the visitor steps to another month and past events then load
- **THEN** that month stays; without the step, the calendar opens on the event

#### Scenario: Opens on today

- **GIVEN** today is Friday November 20 and the next matching event is on December 3
- **WHEN** the visitor opens the Calendar view
- **THEN** it shows November (or the week of November 16), with November 16–19 greyed

### Requirement: The Schedule view's name and address

The Calendar view SHALL be named Schedule (LAB-3665): in the view switch, the phone view picker, the Share summary ("Schedule view"), the Embed dialog ("Week schedule", "Month schedule") and the Week | Month tab list ("Schedule mode"). Elsewhere in this spec, "Calendar" and "the calendar" name this view. It is not behind a flag. Its key in the code and its analytics value stay `calendar`.

Every address the page writes for it SHALL say `view=schedule`: a press on Schedule, Copy link, the Embed link and code, and the embed's "All events on PL Directory" link. `view=calendar`, its value until then, SHALL open Schedule too, on the page and in the embed, and `when=past` SHALL mean nothing with it, in the server's HTML too. A link with `view=calendar` SHALL keep its address until the visitor changes the view.

#### Scenario: An old link

- **GIVEN** an iframe on `/events/embed?view=calendar&cal=month`, made before LAB-3665
- **WHEN** it loads
- **THEN** it shows the Month schedule, `events-embed-viewed` has `view` = `calendar`
- **AND** its "All events on PL Directory" link goes to `/events/all?view=schedule&cal=month`

#### Scenario: Switch to Schedule

- **GIVEN** a visitor on the List
- **WHEN** they press Schedule, in the view switch or the phone view picker
- **THEN** the address has `view=schedule` and `events-view-changed` has `view` = `calendar`

### Requirement: The Map view

When a Maps key is configured, the Map view SHALL show a street map. Zoomed out (below zoom 9), it SHALL show one pin per city that has matching in-person or hybrid events, labelled with the city's count; pressing a city pin SHALL zoom the map into that city (LAB-3353). From zoom 9 in, every matching in-person or hybrid event SHALL have its own round pin with its picture (or its generated cover, LAB-3540) and its focus area colour dot, and a city's event pins SHALL sit around the city's point without covering one another. Pressing an event pin SHALL open its drawer. An event pin SHALL have a green ring when the viewer is going and a brand ring when it is the linked or opened event, drawn on top. "Show all" SHALL fit every city. The map SHALL zoom with the mouse wheel or trackpad, the + and − buttons, and, on wider screens, a slider. The page SHALL NOT scroll while the pointer is over the map. A city pin SHALL sit on the venue of the first of its events, in the view's order, that has a venue position, and on the city's known position only when none of them has one (LAB-3446). An in-person or hybrid event with no city SHALL have a pin on its own venue. A venue or city position at latitude 0 and longitude 0 SHALL count as no position. Online events SHALL be listed under the map, and so SHALL in-person events with neither a city position nor a venue position ("Not on the map"), so no matching event is missing from the view; each row SHALL show up to 3 faces and "N going" like a Week card. A city pin holding an event the viewer is going to SHALL be marked. If the map can't load, it SHALL say so and offer "Try again"; the lists under it still show. Without a Maps key, the view switch SHALL NOT offer Map.

#### Scenario: City pin with several events

- **GIVEN** 3 matching events in Dubai, and the map zoomed out
- **WHEN** the visitor presses the Dubai pin
- **THEN** the map zooms into Dubai, and the 3 events show as 3 picture pins around it
- **AND** pressing one opens its drawer

#### Scenario: Link to one event in Map

- **GIVEN** 3 matching events in Dubai, one of them event A
- **WHEN** a visitor opens `/events/all?view=map&event=<A's uid>`
- **THEN** the map is zoomed into Dubai on its 3 event pins, with A's pin in the brand ring
- **AND** the drawer is open on A

#### Scenario: City with no known position

- **GIVEN** a matching in-person event with no venue position, in a city the locations list has no position for
- **WHEN** the visitor opens the Map view
- **THEN** the event is listed under the map in "Not on the map"

#### Scenario: A city whose stored position is wrong

- **GIVEN** the city "San Francisco" stored with a position in East Asia, and a matching event there with a venue in San Francisco
- **WHEN** the visitor opens the Map view
- **THEN** the San Francisco pin sits on that venue, in California

#### Scenario: A city with no position and an event with a venue

- **GIVEN** a matching event in "Abu Dhabi", which the locations list has no position for, with a venue in Abu Dhabi
- **WHEN** the visitor opens the Map view
- **THEN** the Abu Dhabi pin sits on that venue and "Not on the map" does not list the event

#### Scenario: A venue at 0,0

- **GIVEN** a matching in-person event in "London", which has no position, whose venue is latitude 0 and longitude 0
- **WHEN** the visitor opens the Map view
- **THEN** no pin is placed at 0,0 and the event is listed under the map in "Not on the map"

#### Scenario: No Maps key

- **GIVEN** the build has no Maps key
- **WHEN** a visitor opens `/events/all`
- **THEN** the view switch shows List and Calendar only
- **AND** `?view=map` opens the List view

### Requirement: Every event opens the drawer, and a link opens one event

Pressing an event in any view or in Near you SHALL open the event drawer for that event. Opening `/events/all?event=<uid>` SHALL open the page with that event's drawer open and the event marked in the active view: its list card, its calendar card on its own week, or its event pin, with the map zoomed into its city. Closing the drawer SHALL remove `event` from the address. An unknown uid SHALL open the drawer's "no longer available" state. A link to an event pressed while All Events is open, such as a notice about it, SHALL open it too (LAB-3751).

A link to an event that has ended SHALL open Past in List and Map: once past events have loaded, the page SHALL switch to Past with the event's year selected (the year of its first day), with the drawer open on the event and its card marked when the link's filters show it. It SHALL keep the link's view and filters, and write `when=past` and `year` into the address in place, adding no step to Back; it SHALL record no tab or year change. Until past events load, the page SHALL show Live & upcoming, as for any link without `when=past`. A link that already has `when=past` and either no year or the event's year SHALL stay as it is. The page SHALL NOT switch when the visitor has opened or closed an event, or changed the tab, view or filters, before past events came, nor when past events fail to load, nor in Calendar, which opens on the event's week, nor in the embed. Closing the drawer SHALL leave the visitor on Past. Links to live and upcoming events SHALL open as before.

The drawer's previous and next SHALL step through the events the page shows under the current filters, in the List's order (by list day, then start time), whichever view is open (LAB-3361). On Past they SHALL follow Past's order, newest first, narrowed to its year; in Calendar the past events come first, oldest first, then the List's order (LAB-3418). Stepping SHALL replace the event in the open drawer and the `event` in the address, without closing and reopening the drawer. Previous SHALL be disabled on the first event and next on the last. Other pages that open the drawer SHALL show no previous or next.

#### Scenario: A notice pressed on All Events

- **GIVEN** a member on All Events with a notice about event A among their updates
- **WHEN** they press the notice
- **THEN** A's drawer opens on the page they are on

#### Scenario: Next event

- **GIVEN** the List shows events A, B and C in that order
- **WHEN** a visitor opens B and presses next
- **THEN** the drawer shows C and the address has `event=<C's uid>`
- **AND** previous then shows B again

#### Scenario: Link to a past event

- **GIVEN** an event that ended on March 4, 2025, and an upcoming event
- **WHEN** a visitor opens `/events/all?event=<the past event's uid>`
- **THEN** once past events have loaded, Past shows with 2025 selected, the drawer is open on the past event and its card is marked
- **AND** the address has `when=past&year=2025&event=<its uid>`, and Back leaves the page instead of going to Live & upcoming
- **AND** previous and next step through 2025's past events, newest first
- **AND** closing the drawer leaves the visitor on Past, 2025

#### Scenario: Link to one event in Calendar

- **GIVEN** an event on January 12
- **WHEN** a visitor opens `/events/all?view=calendar&event=<its uid>`
- **THEN** the Week view opens on the week of January 12 with that card marked
- **AND** the drawer is open on that event

### Requirement: Embed opens a dialog with the link and the code

"Embed on a website" in the Share menu (LAB-3540; before it, an "Embed" button, LAB-3352) SHALL open the dialog "Embed these events" in the standard modal shell (LAB-3365, Polina's design on LAB-3352) and copy nothing. It embeds what the page shows, one link `<origin>/events/embed` with the active `view`, the calendar mode on show as `cal` (also when the address has none), but never the calendar's `month` (LAB-3460: an embed opens on today), `when=past` and its `year` while Past is on show (LAB-3418; none for "Most recent", LAB-3540), and each applied filter of search, "Featured events", Mode, Access type, Focus area, Topic, City and Host, under the page address's own keys. The link SHALL NOT carry "Events I'm going to" (`going`), the open event (`event`) or any other parameter, except `details=labos` when the host ticks "Open event details on LabOS" (LAB-3392).

The dialog SHALL show:

- under the title, what the embed shows: "List view", "Week schedule", "Month schedule" or "Map view" (LAB-3665), then each applied filter's chip label (the search text in curly quotes), joined by " · ", or with none "All live & upcoming events" (LAB-3425), on Past "All past events" (LAB-3418);
- a live preview: `/events/embed` with that query, 320px high, loaded only while the dialog is open;
- "Embed code": one line, `<iframe src="<link>" width="100%" height="640" style="border: 1px solid #e2e8f0; border-radius: 12px;" title="<title>" allow="clipboard-write" loading="lazy"></iframe>`, whose title is "Protocol Labs events: " and the filter labels joined by " · ", or "Protocol Labs events" with none; `&`, `"` and `<` escaped; with the line "New events that match appear on their own. Change height to fit your page.";
- the checkbox "Open event details on LabOS", unticked whenever the dialog opens, with the line "In a new tab. Otherwise they open inside the embed." (LAB-3636) Ticked, the preview, the code and the copied link SHALL end with `details=labos` (LAB-3392);
- Copy link (a text button, left) and Copy code (primary, right). Each copies its text and reads "Link copied" / "Code copied" for 2 seconds; a second press starts the 2 seconds again. When the browser refuses the clipboard, a toast SHALL say "Could not copy the link" / "Could not copy the code", the button SHALL keep its label and nothing SHALL be recorded.

Escape, Close and the backdrop SHALL close the dialog, focus SHALL go back to the Embed button, and the page SHALL keep its view and filters.

#### Scenario: Embed the month schedule of Lisbon

- **GIVEN** a visitor on `/events/all?view=schedule&cal=month&city=Lisbon`
- **WHEN** they press Embed
- **THEN** the dialog reads "Month schedule · Lisbon" and previews `/events/embed?view=schedule&cal=month&city=Lisbon`
- **AND** its code has that link and `title="Protocol Labs events: Lisbon"`

#### Scenario: Embed a year of past events

- **GIVEN** a visitor on `/events/all?when=past&year=2025`
- **WHEN** they press Embed
- **THEN** the dialog reads "List view · All past events" and previews `/events/embed?when=past&year=2025`
- **AND** on Live & upcoming, and in Calendar, the link has neither `when` nor `year`

#### Scenario: Copy the link to the map of online events

- **GIVEN** a visitor on `/events/all?view=map&mode=Online&going=true`
- **WHEN** they press Embed, then Copy link
- **THEN** the clipboard holds `<origin>/events/embed?view=map&mode=Online` and the button reads "Link copied" for 2 seconds

### Requirement: The embed shows one view for other sites

`/events/embed` SHALL show only the view and filters in its address, on the page's grey, for anyone, signed in or not, with no member data: no Near you, no Add location, no "Events I'm going to", no Going marks (LAB-3352). Under the view it SHALL show the link "All events on PL Directory ↗", which opens `/events/all` with the same view and filters, and the month the embed's calendar shows once its visitor has moved it (LAB-3460), but not the open event, in a new tab. It SHALL NOT show the site header, the mobile bottom bar, the feedback button, contact support, the rating prompts, the page header ("Submit an event", the events app link), Browse by city, the city header, the toolbar (the tabs and their counts, the year, Filters, the view switch, Share), the focus area pills, the side calendar, the filters or the applied-filter chips (Polina's design, 2026-11-20): the person embedding it chose the view and filters. Pressing an event SHALL open its drawer inside the embed (LAB-3392): the same drawer as the page, with previous / next through the events on show, read signed out whoever is signed in. In the embed the drawer SHALL NOT ask to sign in or show any RSVP control (LAB-3636): no "Are you going?", no "Yes, I'm going", no "RSVP on LabOS" and no pinned bar. Its card SHALL read "Who's going", with "Register" when the event has one and "N members going" as text that opens nothing; an event that has ended shows the ended card (LAB-3426). Opening, stepping and closing the drawer SHALL leave the embed's address and the framing page's history alone, and closing it SHALL leave the view and filters as they were. With `details=labos` in its address, pressing an event SHALL instead open `/events/all?event=<uid>` in a new tab, with no drawer. The embed SHALL NOT open a drawer for `event` in its own address. With no match it SHALL show the page's empty state, and when the events fail to load the page's error state. It SHALL be served only while the native page flag is on (else not found), and SHALL NOT be indexed. Any https site (and LabOS itself) may frame it (see the runtime platform's security headers).

#### Scenario: plrd.org frames online events

- **GIVEN** a plrd.org page with an iframe on `/events/embed?view=map&mode=Online`
- **WHEN** the page loads
- **THEN** the iframe shows the map with only online events, without the LabOS header, "Submit an event" or the toolbar
- **AND** under the map, "All events on PL Directory ↗" links to `/events/all?view=map&mode=Online`
- **WHEN** the reader presses an event
- **THEN** its drawer opens inside the iframe with the event details, "Register" and "N members going" as text, and no "Yes, I'm going", "RSVP on LabOS" or pinned bar
- **WHEN** they close it
- **THEN** the iframe still shows the map with only online events

#### Scenario: An embed of past events

- **GIVEN** an iframe on `/events/embed?when=past`
- **WHEN** the page loads
- **THEN** it shows the past events, newest first, and links to `/events/all?when=past`
- **AND** an embed made before LAB-3418 shows what it showed, its Calendar too, and asks for no past events

#### Scenario: A host sends events to LabOS

- **GIVEN** an iframe on `/events/embed?view=calendar&details=labos`
- **WHEN** the reader presses an event
- **THEN** that event opens on LabOS in a new tab, with its drawer open, and the embed opens no drawer

### Requirement: One Going mark on the page

On the All Events page, an event the signed-in viewer is going to SHALL carry one "Going" pill: a green pill with a white tick and the word "Going", on its List card, Week card and map row. A Month bar is too small for the pill and SHALL carry no going mark; the "Events I'm going to" filter lists those events. On the map, the city pin is marked and the event pin has a green ring instead. No other going mark (badge or tick) SHALL appear on the page. When the viewer says they are going, or no longer going, the event's "N going" on the page SHALL move by one at once, though the page's list of events is cached. Once an event has ended its pill SHALL read "Went" (LAB-3418).

#### Scenario: Going event in the list

- **GIVEN** a signed-in member going to event A
- **WHEN** they open the List view
- **THEN** A's card shows the Going pill

### Requirement: All Events analytics

The page SHALL record these PostHog events:

- `event-drawer-opened` with `source` = `all-events` when the drawer opens from the page, and `embed` when it opens inside `/events/embed` (LAB-3392);
- `events-view-changed` with `view` (`list`, `calendar` or `map`) and, for the calendar, `mode` (`week` or `month`). In this and every other All Events event, `calendar` is the Schedule view: the value stays after its rename (LAB-3665), so the PostHog series stay one;
- `events-when-changed` with `when` (`upcoming` or `past`) and `view`, when the visitor switches tabs (LAB-3418);
- `events-year-changed` with `year` (`2025` or `all`) and `view`, when the visitor picks a year or "All years" on Past (LAB-3418), presses "Show all N past events" (`all`) or "Show all events" in Past's empty state (`all`, unless the year was already `all`). Picking "Most recent" (LAB-3540) SHALL record nothing: it has no approved value;
- `events-filters-applied` with the filter `key` (any of the page's filters: `search`, `focus`, `host`, `city`, `topic`, `mode`, `access`, `going` or `featured`) and its `values`, for every filter change whichever control made it (the rail, a chip, a focus area or location pill, the location picker, a Who hosts row, "Clear all"), once that filter has been still for 300ms; "Clear all" records each filter it empties, with no values;
- `events-city-selected` with `city` and `from` (`tile`, `filter`, `near-you` or `pill`), in addition, whenever a single city is chosen; `pill` when a location pill (LAB-3576) or the location picker (LAB-3750) makes it the only city.
- `events-past-unfolded` with `count` (the past events it shows), when the bar above the List unfolds the recent past on Live & upcoming (LAB-3576); folding records nothing;
- `events-side-tile-opened` with `card` (`going`, `calendars` or `near-you`) when a press opens a tile above the list below 1200px (LAB-3823); closing one, and "Show" in a subscription's toast, record nothing;
- `events-submissions-menu-opened` when the Submissions menu opens, and `events-my-submissions-clicked` when "My submissions" in it is pressed (LAB-3823); its "Submit an event" records the event the button recorded before;
- `events-side-card-clicked` with `card` (`going`, `hosts` or `calendars`) and `action` (`event`, `profile`, `host` or `contributors`; for `calendars`: `browse`, `create`, `calendar`, `focus-area`, `city` or, for an area the member has not subscribed to, `suggested-focus-area`, LAB-3808), when a row or link of "You're going" / "You went", "Who hosts" or "Your calendars" (LAB-3666) is pressed (LAB-3576); a host row also records the Host filter change as `events-filters-applied` with `key` = `host`;
- `events-location-dialog-opened` with `from` (`add`, `change` or `no-events`), when a Near you row opens the "Your location" dialog, and `events-location-saved` with the same `from` when a location is saved there (LAB-3394);
- `events-embed-link-copied` with `view`, `filters_count` (the applied values the link carries) and `details` (`embed`, or `labos` when ticked, LAB-3392), when Copy link in the Embed dialog copies the link (LAB-3352, LAB-3365);
- `events-embed-code-copied` with `view`, `filters_count` and `details`, when Copy code copies the iframe code (LAB-3365);
- `events-embed-viewed` with the `view` it opened on, `referrer_host` (the framing site's host, or null) and `details` (`embed` or `labos`), once per load of `/events/embed`, but not for the Embed dialog's preview, where LabOS frames itself (LAB-3365).

The Share menu's "Copy link" SHALL record nothing.

No filter event SHALL be recorded for filters read from the address on landing, and a later change to another param (the view, the open event) SHALL NOT cancel a pending filter event.

#### Scenario: Opening an event from the list

- **WHEN** a visitor opens event A from the List view
- **THEN** `event-drawer-opened` is recorded with `event_uid` = A's uid and `source` = `all-events`

### Requirement: A signed-in member can open the submit form

Submitting and managing events in LabOS (LAB-3278: the submit form, the edit page, My Submissions and the drawer's "Edit") SHALL be behind the build flag `NEXT_PUBLIC_EVENTS_LOCAL_SUBMIT`; with it off, `/events/submit`, `/events/edit/<uid>` and `/events/mine` SHALL answer not found. `/events/submit` SHALL show the form "Submit Event" to a signed-in member, with "Save as draft" and "Submit Event". A signed-out visitor SHALL be asked to sign in and SHALL return to the form after. The page SHALL have a back control, "Back to events", to `/events/all`. Opened from a team profile's "Submit event" (`/events/submit?team=<team uid>`), it SHALL read "Back to team" and lead to that team's profile.

#### Scenario: A signed-in member opens the form

- **GIVEN** a signed-in member
- **WHEN** they open `/events/submit`
- **THEN** the form shows with "Save as draft" and "Submit Event"

#### Scenario: A signed-out visitor opens the form

- **GIVEN** a signed-out visitor
- **WHEN** they open `/events/submit`
- **THEN** the page asks them to sign in and shows no form
- **AND** after sign-in they are on `/events/submit`

### Requirement: The form keeps the old portal's sections and order

The form SHALL show, top to bottom: the access option, the registration link, the logo with the event name, the format with the venue location and the meeting link, the start and end with the time zone, the description with the agenda, the tags, and the host with co-hosts. Pressing Enter in a single-line field SHALL NOT submit the form.

#### Scenario: Enter in the host field

- **GIVEN** the cursor in the host name field
- **WHEN** the visitor presses Enter
- **THEN** nothing is sent

### Requirement: Access option

The access option SHALL be one choice of "Free/RSVP", "Paid" and "Invite Only", and SHALL start as "Free/RSVP".

#### Scenario: Default access

- **WHEN** a visitor opens the form
- **THEN** the access option reads "Free/RSVP"

### Requirement: Event logo

The logo SHALL be optional. It SHALL accept a PNG or JPEG of at most 4 MB whose width and height differ by at most 10 px. A file that fails SHALL NOT be attached, the earlier logo SHALL stay, and the form SHALL say "Image size should be less than 4MB" or "Image must have a 1:1 aspect ratio". A set logo SHALL offer replace and delete. The file SHALL be uploaded only when the form is sent.

#### Scenario: A wide image

- **WHEN** the visitor picks a 1200 x 600 image
- **THEN** the form says "Image must have a 1:1 aspect ratio" and no logo is set

#### Scenario: A large image

- **WHEN** the visitor picks a 6 MB square image
- **THEN** the form says "Image size should be less than 4MB"

### Requirement: Event name

The event name SHALL be a title-sized plain text field with the placeholder "Enter Event Name" and a limit of 100 characters; extra characters SHALL be cut while typing.

#### Scenario: A long name

- **WHEN** the visitor pastes 150 characters into the name
- **THEN** the field holds the first 100

### Requirement: Format decides the location fields

The format SHALL be one choice of "In Person" (default), "Online" and "Hybrid". In Person SHALL show the venue location. Online SHALL show the meeting link. Hybrid SHALL show both. Changing the format SHALL clear the venue location, the instruction and the meeting link. The meeting link SHALL have the placeholder "Enter Meeting Link" and SHALL be optional.

#### Scenario: From In Person to Online

- **GIVEN** an In Person event with a venue typed
- **WHEN** the visitor picks Online
- **THEN** the venue field is gone, its value is cleared, and the meeting link field shows

### Requirement: Venue location with suggestions and a map

The venue location (placeholder "Enter Venue Location") SHALL be optional and SHALL suggest places while the visitor types. Picking a suggestion or pressing Enter SHALL resolve the place: its city, region, country, position and map link are kept, a small map shows the place, and an "Instruction" field (placeholder "8th Floor, 2nd Building, etc.") appears. Text that is not resolved SHALL still be accepted as the address. Emptying the field SHALL drop the resolved place.

#### Scenario: A suggestion is picked

- **GIVEN** the visitor typed "Avenida da Liberdade"
- **WHEN** they pick a suggestion in Lisbon
- **THEN** a small map shows the place and the Instruction field appears

#### Scenario: Free text

- **GIVEN** the visitor typed "My friend's garage" and picked nothing
- **WHEN** they submit an otherwise valid form
- **THEN** the event is sent with that text as its address and no city

### Requirement: The time zone follows the picked place

When the visitor resolves a venue location, the time zone SHALL switch to that place's time zone, without a message. The typed dates and times SHALL keep their clock values. A failed lookup SHALL change nothing.

#### Scenario: A venue in Tokyo

- **GIVEN** the time zone Europe/Lisbon and a start of 10:00
- **WHEN** the visitor picks a venue in Tokyo
- **THEN** the time zone reads Asia/Tokyo and the start still reads 10:00

### Requirement: Start and end

"Start Date" and "End Date" SHALL each have a date picker and a time list in 15-minute steps. The start calendar SHALL disable days after the end, and the end calendar days before the start. Past dates SHALL be allowed. On one day, the lists SHALL disable start times at or after the end and end times at or before the start.

A date change SHALL keep the start and end times that the visitor picked, in the create form and the edit form. In the edit form, the stored event's times count as picked. While no start time is picked, a new start date SHALL set the start to 12:00 AM. While no end time is picked, a new end date SHALL set the end to 12:00 AM, or to 23:45 on the start's own day. A reset to the defaults SHALL clear the picked times.

On one day, when a kept end time is at or before the start, the form SHALL show 23:45 as the end and SHALL say "End time changed to 11:45 PM so the event ends after it starts" under the dates. The form SHALL keep the picked end time, and SHALL show it again when the dates or the start time allow it. The start time and the other date SHALL not change. When the start is 23:45, no later end exists: the end SHALL not change, the dates SHALL show "End date must be after start date", and the form SHALL send nothing until the end is after the start.

The form SHALL always reject an end before the start. It SHALL reject an end equal to the start on a new event, and on an edited event whose dates or times differ from the ones it loaded with. An edited event that was stored with an equal end SHALL save while its dates and times are the loaded ones, also after a change and a change back, a time zone change or "Clear form". In that case a date change back to the loaded dates SHALL keep the loaded end and show no note.

#### Scenario: Same-day event

- **GIVEN** a start date of Dec 3 and no picked end time
- **WHEN** the visitor picks Dec 3 as the end date
- **THEN** the end time reads 23:45

#### Scenario: A moved event keeps its times

- **GIVEN** the edit form for an event on Dec 25, 4:00 PM to 5:00 PM
- **WHEN** the visitor changes the end date and then the start date to Dec 26
- **THEN** the event reads Dec 26, 4:00 PM to 5:00 PM

#### Scenario: An overnight event passes one day

- **GIVEN** an event from Dec 25, 10:00 PM to Dec 26, 2:00 AM
- **WHEN** the visitor changes the start date to Dec 26
- **THEN** the end time reads 23:45 and the form says "End time changed to 11:45 PM so the event ends after it starts"
- **WHEN** the visitor then changes the end date to Dec 27
- **THEN** the end time reads 2:00 AM again and the note goes away

#### Scenario: A stored equal-time event saves after a title edit

- **GIVEN** the edit form for an event stored on Jan 28, 10:00 AM to 10:00 AM
- **WHEN** the visitor changes only the event name and saves
- **THEN** the form sends the event with its dates and times as stored

#### Scenario: No end after a 23:45 start

- **GIVEN** a start of Dec 3, 23:45 and an end of Dec 4, 12:00 AM
- **WHEN** the visitor picks Dec 3 as the end date
- **THEN** the start, the dates and the end time do not change, the form says "End date must be after start date", and the form sends nothing

#### Scenario: End before start is not offered

- **GIVEN** a start of Dec 3, 10:00 and an end date of Dec 3
- **WHEN** the visitor opens the end time list
- **THEN** 10:00 and every earlier time are disabled

### Requirement: Time zone picker

The time zone SHALL be picked from a searchable list (placeholder "Search timezone", empty result "No timezones found") and SHALL start as the visitor's own time zone. Changing it SHALL keep the typed clock values.

#### Scenario: Default time zone

- **WHEN** a visitor whose browser is in Europe/Lisbon opens the form
- **THEN** the time zone reads Europe/Lisbon

### Requirement: Description

The description SHALL be optional rich text, opened with "Add Description", with the placeholder "Enter description" and the tools bold, italic, strikethrough, underline, link, two heading levels, bullet and numbered lists and four alignments. A description with no text SHALL be sent as empty. Wherever LabOS shows a description, it SHALL show only safe formatting.

The event editor SHALL stop text input and trim pasted text at 10,000 characters (LAB-3442). The counter SHALL exclude HTML tags and count nonbreaking spaces as spaces. Submit SHALL also check the length.

#### Scenario: A formatted description

- **WHEN** the visitor types a heading and a bullet list and submits
- **THEN** the event drawer shows the heading and the list

#### Scenario: A script in the description

- **GIVEN** an event whose description holds a script tag
- **WHEN** its drawer opens
- **THEN** the script does not run and is not shown

### Requirement: Agenda from pasted text

The description SHALL show the hint "Type /Agenda to Add Agenda". The command SHALL open the agenda box: a sample "Agenda Format" card, one text area ("Paste or Type Date, Time, Title and Description of the Agenda"), "Cancel" and "Add". "Add" SHALL turn the text into sessions grouped by day, shown as "start – end • title" in the event's time zone. An agenda SHALL offer "Add/Edit" and "Remove all", which asks "Remove All Agenda Items?" first.

#### Scenario: A one-day agenda

- **GIVEN** an event on Jan 28 and the text "10:00 AM - 10:30 AM Opening Ceremony"
- **WHEN** the visitor presses "Add"
- **THEN** the agenda shows "Day 1" with "10:00 AM – 10:30 AM • Opening Ceremony"

#### Scenario: No dates yet

- **GIVEN** no start or end date
- **WHEN** the visitor presses "Add" on agenda text
- **THEN** the form says "Please select start and end date before adding agenda items."

#### Scenario: Text with no times

- **WHEN** the visitor adds agenda text that has no times
- **THEN** the form shows a message that times are missing and keeps the text

### Requirement: Agenda sessions stay inside the event

When the form is sent with an agenda, in any mode, each session SHALL be inside the event's start and end and SHALL end after it starts. Otherwise the form SHALL show a message under the agenda that names the session and SHALL send nothing. Changing the event's time zone SHALL keep each session's clock time.

#### Scenario: A session after the event ends

- **GIVEN** an event that ends on Jan 28 and an agenda session on Jan 29
- **WHEN** the visitor presses "Submit Event"
- **THEN** the form says the session is after the event ends and nothing is sent

### Requirement: Tags

"Choose Event tag(s)" SHALL offer the chips "Talks & Presentation", "Hackathon", "Workshop", "Art Exhibition" and "Social Event", with "Talks & Presentation" selected on a new form. In "Type your tag here", Enter, a comma, or loss of focus SHALL add the text as a removable tag (LAB-3448). The field SHALL ignore empty tags and compare duplicates without regard to case.

#### Scenario: A custom tag

- **WHEN** the visitor types "Demo Day" and presses Enter
- **THEN** a "Demo Day" chip is added and the form is not sent

### Requirement: Host and co-hosts

The host section SHALL have a host name ("Enter Host Name") and an optional host email ("Enter Host Email"). "Add Co-Host" SHALL add a row with a name and an optional email, and each row SHALL have a remove control. The title SHALL read "Host (N)", where N counts the host and the co-hosts. The host and co-host fields SHALL align on desktop and at 375 pixels (LAB-3449).

If the host email is not empty and is invalid, Submit and Save as draft SHALL stop and show "Enter a valid email" under the host email field (LAB-3453).

#### Scenario: Two co-hosts

- **WHEN** the visitor adds two co-host rows
- **THEN** the title reads "Host (3)"

### Requirement: Host name suggestions

On the submit and edit forms, the host name and each co-host name SHALL suggest directory members and teams while the visitor types (LAB-3655). After 2 or more characters and a 300 ms pause, the form SHALL list up to 8 members and teams whose name holds the text, in the order the API gives. Only the answer for the text in the field SHALL show, never one for an earlier text.

#### Scenario: Suggestions for a host name

- **GIVEN** a signed-in member on Submit Event
- **WHEN** they type "Proto" in the host name and pause
- **THEN** a list shows the matching members and teams under the field

#### Scenario: One character

- **WHEN** the visitor types "P" in a host name
- **THEN** nothing is looked up and no list shows

### Requirement: A host suggestion row

Each suggestion SHALL show a 24px picture, the name, and a grey line under it: the member's team, "Member" when they have none, or "Team" for a team. A member's photo SHALL be round and a team's logo a square with 4px corners; with no picture, the generated mark for the name SHALL show. A row SHALL be at least 40px tall, and 44px below 640px.

#### Scenario: A member with no team

- **GIVEN** a suggested member with no team and no photo
- **THEN** the row shows the generated mark, their name and "Member"

### Requirement: Picking a host suggestion

Picking a suggestion, with a press or with the arrows and Enter, SHALL put its directory name in that row's name field, link the row to it, clear that field's message, close the list and keep the focus in the field. It SHALL NOT change any email and SHALL NOT send the form. Escape, leaving the field or a press outside SHALL close the list. Only one suggestion SHALL be highlighted: a pointer moving over a row SHALL move the highlight to it, and the arrows SHALL scroll the list to keep it in view.

#### Scenario: Keyboard pick

- **GIVEN** the visitor typed "Proto" in a co-host name and the list shows "Protocol Labs"
- **WHEN** they press the down arrow to it and press Enter
- **THEN** the co-host name reads "Protocol Labs", its email is unchanged and the form is not sent

#### Scenario: Tab with a long list open

- **GIVEN** the visitor typed "pro" in the host name and the list shows more names than fit, so it scrolls
- **WHEN** they press Tab
- **THEN** the focus moves to the host email and the list closes

#### Scenario: A new set of suggestions starts at the top

- **GIVEN** the visitor scrolled the host suggestions down
- **WHEN** they type more and other names are suggested
- **THEN** the list shows its first name at the top

### Requirement: Host suggestions leave out names already used

A row's suggestions SHALL leave out the member or team linked in another host row, and every name in an unlinked other row, compared trimmed and in any case. A namesake with another uid SHALL stay, told apart by its grey line. A row's own text SHALL NOT leave out a suggestion. Known limit: two namesakes with the same grey line (the same team, or both "Member") look the same in the list.

#### Scenario: A co-host already named

- **GIVEN** the host is "Protocol Labs", typed and not linked
- **WHEN** the visitor types "Proto" in a co-host name
- **THEN** "Protocol Labs" is not suggested

#### Scenario: A namesake

- **GIVEN** the host is linked to "Ada Lovelace" of Protocol Labs, and another member "Ada Lovelace" is in Filecoin
- **WHEN** the visitor types "Ada" in a co-host name
- **THEN** only "Ada Lovelace" of Filecoin is suggested

### Requirement: Host names stay free text

A visitor SHALL be able to send any typed host or co-host name without picking a suggestion; the checks and their messages SHALL NOT change. No list, message or spinner SHALL show while the lookup first loads, when it finds nothing, or when it fails, and the form SHALL never wait for it.

#### Scenario: A name with no pick

- **GIVEN** the visitor typed "Proto Friends" as the host and picked nothing
- **WHEN** they submit an otherwise valid form
- **THEN** the event is sent with the host "Proto Friends"

#### Scenario: The lookup fails

- **GIVEN** the host lookup fails
- **WHEN** the visitor types a host name
- **THEN** no list shows and the form works as before

### Requirement: A picked host stays linked

Picking a suggestion SHALL link that row to the picked member or team, and Submit and Save as draft SHALL send it as `hostLink` and `coHosts[i].link` (`{ kind, uid }`). A row whose link was never set or read SHALL send no link key, so the backend keeps what it stored. Removing a co-host SHALL remove its link; Add Co-Host SHALL start a row with none. The picture SHALL NOT be sent.

#### Scenario: A sent link

- **GIVEN** the visitor picked the team "Protocol Labs" for co-host 1
- **WHEN** they save the event
- **THEN** co-host 1 is sent with `link: { kind: "team", uid: <team uid> }`

#### Scenario: A link to a hidden profile

- **GIVEN** an event whose host is linked to a member who is now hidden, so the event read gives no link
- **WHEN** its submitter changes the description and saves
- **THEN** the event is sent with no `hostLink` key, and the stored link stays

### Requirement: An edit of a linked host name

An edit that leaves a row's name other than the name it was picked or loaded with (trimmed, any case) SHALL clear its link and send `null`. An edit back to that name SHALL bring the link and its picture back, unless another row holds that member or team by then; for a loaded link the form could not read, it SHALL send no link key again.

#### Scenario: A pick, then a typed change

- **GIVEN** the visitor picked "Ada Lovelace" (member m1) as the host
- **WHEN** they type one more letter in the host name
- **THEN** the host has no link, and the event is sent with `hostLink: null`

#### Scenario: A typed letter, then deleted

- **GIVEN** the visitor picked "Ada Lovelace" (member m1) as the host
- **WHEN** they type one more letter and delete it
- **THEN** her picture shows again and the event is sent with `hostLink: { kind: "member", uid: "m1" }`

### Requirement: The edit form keeps saved host links

The edit form SHALL read the saved links from the event read (`details.host.link`, `details.coHosts[i].link`), each co-host row taking the link of the first unused co-host with the same name (trimmed, any case), and send them back unchanged. The picture SHALL be the matching `match` image, else the generated mark. A missing or malformed link SHALL read as unknown and SHALL NOT be sent.

#### Scenario: An edit that changes nothing on the hosts

- **GIVEN** an event whose host "Ada Lovelace" is linked to member m1
- **WHEN** its submitter changes the description and saves
- **THEN** the event is sent with `hostLink: { kind: "member", uid: "m1" }`

### Requirement: A linked host row shows its picture

While a row is linked, its name field SHALL show the linked member's or team's picture at 20px before the text (a member's round, a team's a square with 4px corners, the generated mark when there is none), and the input SHALL be described by its message, when one shows, and by "Linked to <name>'s profile". While the form saves, the picture SHALL dim with its disabled input. An unlinked row SHALL show neither.

#### Scenario: A picked member

- **WHEN** the visitor picks "Ada Lovelace" as the host
- **THEN** her photo shows inside the host name field and a screen reader hears "Linked to Ada Lovelace's profile"

### Requirement: Registration link

The registration link ("Enter Registration Link") SHALL be optional. A link typed with no "https://" SHALL be accepted. The form SHALL NOT import an event from Luma or any other site.

#### Scenario: A link with no scheme

- **GIVEN** the registration link `lu.ma/abc`
- **WHEN** the member submits a valid form
- **THEN** the event is sent with `https://lu.ma/abc`

### Requirement: Website link and social handles

The submit and edit forms SHALL show "Website Link" ("Enter Website Link") after the host (LAB-3455), then "Social Handles" (LAB-3450). Social Handles SHALL be rows of a platform (X/Twitter, Discord, Bluesky, Mastodon, Telegram, Email) and a handle ("Enter your handle"), with "Add More" and a remove control. X/Twitter SHALL keep the stored value `twitter` (LAB-3452). A handle that is not a web address SHALL be turned into the platform's profile address when sent.

#### Scenario: A Twitter handle

- **GIVEN** the edit page with the handle "@plabs" on Twitter
- **WHEN** the member saves
- **THEN** the event stores `https://x.com/plabs`

#### Scenario: A handle with no platform

- **GIVEN** a handle typed in a row with no platform chosen
- **WHEN** the member saves
- **THEN** the row says "Please select a platform" and nothing is sent

### Requirement: Submit Event checks the form

"Submit Event" SHALL send nothing while a check fails, SHALL show each message under its field and SHALL scroll to the first one. The checks SHALL be: "Event name required"; "Start date and end date is required"; "Time zone is required"; "At least one tag is required"; "Enter a valid host name"; "Co-host name is required"; "Enter a valid email" for a co-host; "Enter a valid registration link"; "Enter a valid website link"; and the social handle and agenda checks.

#### Scenario: No tag

- **GIVEN** a form with every tag removed
- **WHEN** the visitor presses "Submit Event"
- **THEN** the tag box says "At least one tag is required" and nothing is sent

#### Scenario: No host

- **GIVEN** a form with an empty host name
- **WHEN** the visitor presses "Submit Event"
- **THEN** the host section says "Enter a valid host name"

#### Scenario: No location is allowed

- **GIVEN** an In Person event with no venue location and every required field filled
- **WHEN** the visitor presses "Submit Event"
- **THEN** the event is sent

### Requirement: Save as draft

"Save as draft" SHALL need only the event name, the start and end and the time zone; filled social handles and an agenda SHALL still be checked. On success it SHALL say "Draft Event Created Successfully" and open the event's edit page. A draft SHALL be visible to its submitter only.

#### Scenario: A draft with no tag and no host

- **GIVEN** a form with a name, dates and a time zone only
- **WHEN** the member presses "Save as draft"
- **THEN** the draft is saved and its edit page opens

#### Scenario: A draft with no name

- **GIVEN** a form with no name
- **WHEN** the member presses "Save as draft"
- **THEN** the form says "Event name required"

### Requirement: Clear form and Preview

"Clear form" SHALL ask "Are you sure you want to clear this form?" with "Clicking confirm will remove all information you've entered in the event submission form". On confirm it SHALL reset every field and say "Form has been cleared successfully"; nothing SHALL be sent, and on the edit page the event itself SHALL stay. "Preview" SHALL show the event as LabOS will show it, from the values typed so far, with a way back to the form.

Preview SHALL show an in-person or hybrid venue only if the form has a resolved place (LAB-3447). Preview and the read-only edit view SHALL use the drawer's rules for the venue instruction, social links, website, and registration.

#### Scenario: Clear is cancelled

- **GIVEN** a filled form
- **WHEN** the visitor presses "Clear form" and then "Cancel"
- **THEN** the form is unchanged

#### Scenario: Preview

- **GIVEN** a form with a name and dates
- **WHEN** the visitor presses "Preview"
- **THEN** the event shows as it will look, and "Back" returns to the form with its values

### Requirement: After Submit Event

A sent form SHALL be sent once; the button SHALL be disabled while the request runs. Success SHALL say "Event Created Successfully" and open the event's edit page, which shows the event's status: "Approved" when the backend published it, "Submitted" when it waits for approval. The page SHALL NOT decide the status itself.

#### Scenario: A member with forum access submits

- **GIVEN** a signed-in member whose submission the backend publishes
- **WHEN** they submit a valid form
- **THEN** the message "Event Created Successfully" shows and the edit page of the new event opens with the status "Approved"

#### Scenario: A member without forum access submits

- **GIVEN** a signed-in member whose submission the backend holds
- **WHEN** they submit a valid form
- **THEN** the edit page of the new event opens with the status "Submitted"

#### Scenario: Double press

- **GIVEN** a valid form
- **WHEN** the visitor presses "Submit Event" twice quickly
- **THEN** one request is sent

### Requirement: A failed request keeps the form

When the logo upload or the event request fails, the form SHALL keep everything typed and SHALL say "Something went wrong please try again.". When the answer is "too many submissions", the message SHALL say to try again later.

#### Scenario: The request fails

- **GIVEN** a valid form and a backend that answers with a server error
- **WHEN** the visitor presses "Submit Event"
- **THEN** the form still holds every value and the message shows

#### Scenario: Too many submissions

- **GIVEN** a member over the submission limit
- **WHEN** they submit a valid form
- **THEN** the form keeps its values and says to try again later

### Requirement: The edit page opens read-only

`/events/edit/<uid>` SHALL be open to the event's submitter and to a directory admin; anyone else, and an unknown event, SHALL see "Oops! This event is no longer available." with "Back to my events". The page SHALL open as a read-only view of the event with its status and an "Edit" button. "Edit" SHALL unlock the form. A rejected event SHALL stay read-only for its submitter. A failed check on save SHALL unlock the form by itself.

#### Scenario: The submitter opens their event

- **GIVEN** an event member M submitted
- **WHEN** M opens its edit page
- **THEN** the event shows read-only with its status and "Edit"

#### Scenario: Another member opens the address

- **GIVEN** an event member M submitted
- **WHEN** member N, who is not a directory admin, opens its edit page
- **THEN** the page says the event is no longer available

#### Scenario: A rejected event

- **GIVEN** member M's rejected event
- **WHEN** M opens its edit page
- **THEN** the event shows read-only with "Rejected" and no "Edit"

### Requirement: Saving on the edit page

While editing, a draft SHALL offer "Save as draft" and "Submit"; any other event SHALL offer "Save Changes". "Submit" and "Save Changes" SHALL run the Submit Event checks. A saved draft SHALL stay a draft. "Submit" SHALL send the draft for publishing ("Event Submitted Successfully"). "Save Changes" SHALL keep the event's status ("Event Updated Successfully"). After a save the page SHALL return to the read-only view. A failed save SHALL say "Failed to update event. Please try again.".

#### Scenario: A draft is submitted

- **GIVEN** member M's draft with a tag and a host
- **WHEN** M presses "Edit" and then "Submit"
- **THEN** the message "Event Submitted Successfully" shows and the status is "Submitted" or "Approved"

#### Scenario: An approved event is corrected

- **GIVEN** member M's approved event
- **WHEN** M changes the dates and presses "Save Changes"
- **THEN** the message "Event Updated Successfully" shows and the status is still "Approved"

#### Scenario: A draft submitted without a host

- **GIVEN** member M's draft with no host name
- **WHEN** M presses "Submit"
- **THEN** the form unlocks and says "Enter a valid host name"

### Requirement: Delete Event

"Delete Event" SHALL show on the edit page and in My Submissions for an event that is not approved; a directory admin SHALL also get it for an approved event. It SHALL ask "Are you sure you want to delete?" with "Clicking delete will remove the event from the list." and the buttons "Cancel" and "Delete". After a delete the message SHALL be "Event deleted successfully" and My Submissions SHALL open. A failed delete SHALL say "Something went wrong please try again.".

#### Scenario: A submitter deletes a draft

- **GIVEN** member M's draft
- **WHEN** M presses "Delete Event" and confirms
- **THEN** the message "Event deleted successfully" shows and the draft is gone from My Submissions

#### Scenario: An approved event

- **GIVEN** member M's approved event, and M is not a directory admin
- **WHEN** M opens its edit page
- **THEN** there is no "Delete Event"

#### Scenario: Delete is cancelled

- **GIVEN** the delete question is open
- **WHEN** the member presses "Cancel"
- **THEN** the event is unchanged

### Requirement: My Submissions lists the member's events

`/events/mine` SHALL list the signed-in member's events of every status. Each row SHALL show the name, a status ("Draft", "Submitted", "Approved" or "Rejected"), "Last Modified" with its date and time, and its buttons: "Modify" and "Delete" for a draft or submitted event, "Modify" for an approved one, "View" and "Delete" for a rejected one. "Modify" and "View" SHALL open the edit page. Rows SHALL be grouped under month headings, earliest month first.

#### Scenario: One event of each status

- **GIVEN** member M has a draft, a submitted, an approved and a rejected event
- **WHEN** M opens `/events/mine`
- **THEN** each shows its status, the approved one has no "Delete" and the rejected one has "View"

#### Scenario: Month headings

- **GIVEN** upcoming events in December 2026 and January 2027
- **WHEN** M opens `/events/mine`
- **THEN** the December event is under "DEC 2026", above "JAN 2027"

### Requirement: My Submissions can be searched and switched between upcoming and past

The page SHALL have a search "Search by event name" that applies on Enter and matches the name ignoring case, with a control that clears it, and a switch "Upcoming" (default) / "Past". An event SHALL be upcoming when its end is not in the past. Changing the switch SHALL clear the search.

The switch SHALL use `PillSwitch` (LAB-3481). The pill SHALL slide to the selected period. With reduced motion on, the pill SHALL move at once.

#### Scenario: Past events

- **GIVEN** an event that ended last month
- **WHEN** M switches to "Past"
- **THEN** the event is listed

#### Scenario: Search

- **GIVEN** events named "Lisbon Meetup" and "Denver Hack Day"
- **WHEN** M types "lisbon" and presses Enter
- **THEN** only "Lisbon Meetup" is listed

### Requirement: My Submissions has empty, signed-out and error states

With no rows, also after a search, the page SHALL say "No Events currently available". A signed-out visitor SHALL be asked to sign in and SHALL return to the page after. When the list can't load, the page SHALL say so and offer "Try again".

#### Scenario: No submissions

- **GIVEN** a signed-in member who submitted nothing
- **WHEN** they open `/events/mine`
- **THEN** the page says "No Events currently available"

#### Scenario: Signed out

- **GIVEN** a signed-out visitor
- **WHEN** they open `/events/mine`
- **THEN** they are asked to sign in, and after sign-in they are on `/events/mine`

### Requirement: The event drawer leads to the edit page

The event drawer SHALL show "Edit" to the member who submitted the event and to a directory admin, and to nobody else. It SHALL open the event's edit page. When its submitter or a directory admin opens an event that is not approved, the drawer SHALL show its status and SHALL NOT offer "I'm going". Any other viewer SHALL get the drawer's "no longer available" state.

#### Scenario: Another member opens the drawer

- **GIVEN** an approved event member M submitted
- **WHEN** member N, who is not a directory admin, opens its drawer
- **THEN** there is no "Edit"

#### Scenario: Another member opens a submitted event by link

- **GIVEN** an event that waits for approval
- **WHEN** a member who did not submit it opens `/events/all?event=<its uid>`
- **THEN** the drawer says the event is no longer available

### Requirement: All-day events show dates without a time

For an all-day event, every card, the calendar, My Submissions and the drawer SHALL show its date or date range and SHALL NOT show a start time, an end time or a UTC offset. The submit form SHALL NOT create all-day events; they come from partner apps. An all-day event SHALL run to the end of its last day in its own time zone: it SHALL read Live from midnight of its first day there, stay under Live & upcoming through its last day, and then move to Past, where its day line carries its year as any past event's does (LAB-3418).

#### Scenario: A three-day conference

- **GIVEN** an all-day event on Jul 24–26
- **WHEN** a visitor opens the List view
- **THEN** its card under Jul 24 reads "Day 1 of 3" with no time

#### Scenario: An all-day event on its last day

- **GIVEN** an all-day event on Jul 24–26 in Los Angeles
- **WHEN** a visitor opens `/events/all` at 11 PM on Jul 26 in Los Angeles
- **THEN** the event is under Live & upcoming and reads Live, not under Past

### Requirement: Submit and My Submissions analytics

The page SHALL send `events-submit-form-opened`; `events-submit-form-submitted` with the result (`approved`, `submitted` or `draft`); `events-submit-form-failed` with the status code; `events-my-submissions-opened`; `events-event-edited`; and `events-event-deleted`. No event SHALL carry an email or the event's text.

#### Scenario: A published submission

- **GIVEN** a signed-in member
- **WHEN** their submission is published
- **THEN** `events-submit-form-submitted` is sent with result `approved`

### Requirement: The sticky head and the pill rows

The toolbar and the filter row (below 1024px the toolbar, the Filters bar, the focus area pills, the location pills and the applied filters) SHALL stick under the navbar as one block in List, Calendar and Map while the events scroll (LAB-3576). The block's height changes (rows wrap, chips come and go), so it SHALL be measured: the List's date labels, the side calendar and every scroll target (a day pressed in the side calendar, the Today rule) SHALL sit under its resting bottom. Once it floats over the events it SHALL draw a shadow under it.

From 1024px the block SHALL be the toolbar, then the filter row (LAB-3750). Below 1024px the pill rows SHALL sit above the Filters bar, and the Live & upcoming | Past tabs SHALL scroll away under the navbar. While the visitor scrolls down, the block SHALL slide up until only the Filters bar stays under the navbar; scrolling up (or reaching the top of the page) SHALL bring the pill rows back. The slide SHALL move only the block, never the events below it. The embed SHALL have no pill rows and no sticky block beyond what it has today.

#### Scenario: Desktop

- **WHEN** a visitor scrolls the List on a 1440px screen
- **THEN** the toolbar and the filter row stay under the navbar, and Share scrolls away with the title
- **AND** each day's date label and the side calendar stick under them, and a day pressed in the side calendar lands under them

#### Scenario: Phone, scrolling down and up

- **GIVEN** a 390px screen
- **WHEN** the visitor scrolls the List down
- **THEN** the pill rows slide away and only the Filters bar with Submissions stays under the navbar
- **AND** when they scroll up a little, the pill rows come back and the cards do not jump

### Requirement: Applied filters stay in view below 1024px

Below 1024px, with any filter applied, the sticky head SHALL end with one row (LAB-3823): the number of events that match on the tab on show ("10 events", "1 event"; in Schedule the tab follows the calendar), then every applied filter as a removable chip, Focus area and City too, then "Clear all" from the first filter, then "Save as calendar" when it applies (see "Save as calendar beside the chips"). It SHALL stay in view with the Filters bar when the pills slide away. The chips SHALL keep one line that scrolls sideways, to the screen's edge below 640px, while the count stays in place. While past events load there SHALL be no count, not "0 events". With no filter there SHALL be no row. After a chip is removed the focus SHALL move to the next one, and after the last one, or "Clear all", to the list, where a second Enter presses nothing. The row SHALL NOT show from 1024px, where the chips under the head stay as they are, nor in the embed.

#### Scenario: Scrolling down a filtered list on a phone

- **GIVEN** `/events/all?focus=FA4&city=Lisbon&mode=Online` on a 390px screen
- **WHEN** the visitor scrolls down
- **THEN** the pills slide away, and the count with the chips "Neurotech", "Lisbon" and "Online" stays under the Filters bar

#### Scenario: Removing the last filter

- **WHEN** the visitor removes the only chip with the keyboard
- **THEN** the row goes and the list has the focus, so a second Enter opens nothing

#### Scenario: Past in Schedule on a phone

- **GIVEN** `/events/all?view=schedule&mode=Online` on a 390px screen
- **WHEN** the visitor presses Past, or moves the calendar to a past month
- **THEN** the row counts the past events that match, as the Past tab does

### Requirement: The location pills

Below 1024px (from there the filter row's location picker takes their place, LAB-3750), under the focus area pills, in List, Calendar and Map, a row of location pills SHALL show "All locations", led by a pin icon, then the cities with in-person or hybrid events in the tab on show, the most events first (then by name), each with its count (LAB-3576). Online events have no city and SHALL NOT count. The first six cities SHALL show; when there are more, "+N cities" ("+1 city") SHALL show the rest in the same row. A picked city SHALL always show, also when it is past the first six. The pills SHALL be the City filter: a press SHALL add or remove that city in `?city=`, more than one can be on, and "All locations" SHALL clear them; the rail's City section SHALL show the same selection. One picked city in List SHALL still show its city header. The pills SHALL use the focus area pills' style, and SHALL tell assistive technology whether each is on. On phones the row SHALL scroll sideways. The embed SHALL have no location pills.

#### Scenario: Pick a city from the row

- **GIVEN** upcoming events in Lisbon (3), Berlin (2) and New York (1)
- **WHEN** the visitor presses "Berlin 2"
- **THEN** only Berlin events show, the address has `city=Berlin`, the Berlin header shows in List, and the rail's City section has Berlin checked
- **AND** "All locations" clears it

#### Scenario: More than six cities

- **GIVEN** upcoming events in nine cities
- **WHEN** the visitor opens `/events/all?city=Dubai`, where Dubai has the fewest events
- **THEN** the row shows the six busiest cities, Dubai (on) and "+2 cities"
- **AND** "+2 cities" shows the other two

#### Scenario: Online events

- **GIVEN** 4 upcoming events, of which 2 are online
- **WHEN** the visitor opens the page
- **THEN** the location pills count only the 2 in-person and hybrid events

### Requirement: The filter row

From 1024px, under the toolbar in List, Calendar and Map, one row SHALL hold the quick filters (LAB-3750, Polina's calm bar): the location picker, a hairline, the four focus area pills with their counts and, at the far right, "More filters". It SHALL NOT wrap at any width, with the rail open or closed: when room is short the focus area pills SHALL scroll sideways between the other two, fading out at a side only while there is more that way. Below 1024px the row SHALL NOT show; the pill rows and the Filters bar stay. The embed SHALL NOT have it.

The location picker SHALL be a pill with a pin. It SHALL read "Anywhere" with no city picked, else the first picked city and "+N" for the others, in a light brand tint; a name wider than 220px SHALL end in an ellipsis, with every picked city in the title and the accessible name. It SHALL be the City filter (`?city=`), the same selection as the rail's City section. A press SHALL open a menu with the search field "Search by your city", "Anywhere" and the cities with in-person or hybrid events in the tab on show, the most events first (then by name), each with a checkbox and its count. A picked city with no event in the tab SHALL be a ticked row at 0. Until past events are in, or when they failed to load, the menu SHALL show no counts and no "No events in …" line on Past. The row under the pointer or the keyboard SHALL have a grey ground, ticked or not; a tick alone SHALL have none. "Anywhere" SHALL count every event of the tab before filters, online ones too, SHALL be ticked while no city is picked, and SHALL clear the cities and close the menu. A press on a city SHALL add or remove it and keep the menu open, so several can be picked. Online events are under Mode in More filters.

Typing SHALL narrow the cities to those whose name holds the text, ignoring case and accents; "Anywhere" SHALL stay. With no match the menu SHALL say "No events in <text> yet". The text SHALL NOT be a filter, SHALL record nothing and SHALL be empty the next time the menu opens. The keyboard focus SHALL stay in the field: Down and Up SHALL walk the rows (Down goes to the first match when there is a text), Enter SHALL press the row, and Escape SHALL close the menu. Moving the pointer over a row SHALL NOT take the focus out of the field.

#### Scenario: Picking cities

- **GIVEN** a 1440px screen and upcoming events in Lisbon (5) and Berlin (4), and 2 online
- **WHEN** the visitor opens "Anywhere"
- **THEN** the menu lists "Anywhere" with 11, ticked, then "Lisbon" with 5 and "Berlin" with 4
- **WHEN** they tick Lisbon and then Berlin
- **THEN** the menu stays open, the pill reads "Lisbon +1", the address has `city=Lisbon|Berlin`, and chips show both

#### Scenario: Searching by part of a name

- **WHEN** the visitor types "sao" in "Search by your city" and there are events in São Paulo
- **THEN** the menu lists "Anywhere" and "São Paulo"
- **AND** Down and Enter tick São Paulo

#### Scenario: No events in the city

- **WHEN** the visitor types "Atlantis"
- **THEN** the menu says "No events in Atlantis yet" under "Anywhere", and the page's events do not change

#### Scenario: A narrow desktop

- **WHEN** the visitor opens the rail on a 1024px screen
- **THEN** the filter row stays one line, the focus areas scroll sideways, and "More filters" stays at the far right

### Requirement: The recent past opens above today

On the List's Live & upcoming tab, when there are past events that match, a dashed full-width bar SHALL sit above the list (LAB-3576, the R&D mock of 2026-12-08). It SHALL read "Show the 10 most recent past events" when more than 10 past events match, else "Show the N past events" ("Show the past event" for one). It SHALL NOT show before past events have loaded, when they fail to, when none matches, on Past, in Calendar, in Map or in the embed. A press SHALL unfold the most recent past events that match (at most 10) above the live list, oldest first, so time runs down to a "Today · <Mon D>" rule across the list, and SHALL scroll so the rule sits mid-screen with the live list below it. The bar SHALL then read "Hide past events". The rule SHALL carry "Hide past events" while the past is unfolded; a press on it SHALL fold the past away and keep the live list where it is on screen. The past events SHALL take the filters of the page, and the bar's count SHALL follow them. When the unfolded past goes (the Past tab, or filters that leave no past event), it SHALL fold, and when it comes back the bar SHALL show folded: only a press on the bar unfolds it, with its scroll and its `events-past-unfolded`. For a signed-in member, an unfolded past event they went to SHALL carry "Went", as on Past; which events they went to SHALL be asked for once the past is unfolded, not on every load.

A past event on Live & upcoming, and every event on the Past tab, SHALL be drawn as past: a dashed border, no fill and a greyed picture or cover; its date label is greyed too. The Past tab SHALL start with the same "Today · <Mon D>" rule above its list, with no "Hide past events". The tabs SHALL NOT follow the scroll in List: Live & upcoming SHALL stay selected while the past is unfolded, wherever the page is scrolled, and a press on it, already selected, SHALL do nothing. Only a press on Past SHALL select Past and open the Past tab as before (`when=past`, most recent first, "Show all N past events" at its foot).

#### Scenario: Unfold the recent past

- **GIVEN** today is Dec 8, 4 live and upcoming events and 37 past ones
- **WHEN** the visitor opens `/events/all` and presses "Show the 10 most recent past events"
- **THEN** the 10 most recent past events show above "Today · Dec 8", oldest first, as dashed grey cards
- **AND** the rule is mid-screen with the first live events under it, and the address is unchanged

#### Scenario: Hide from the rule

- **GIVEN** the past unfolded and the visitor scrolled so the live list fills the screen
- **WHEN** they press "Hide past events" on the Today rule
- **THEN** the past events fold away and the live event at the top of the screen stays in place

#### Scenario: The tabs do not follow the scroll

- **GIVEN** the past unfolded
- **WHEN** the visitor scrolls up until past events reach the top of the list
- **THEN** Live & upcoming stays selected and the address still has no `when`
- **AND** only a press on Past selects Past and writes `when=past`

#### Scenario: The past stays folded after Past

- **GIVEN** the past unfolded on Live & upcoming
- **WHEN** the visitor presses Past, then Live & upcoming
- **THEN** the list starts with the bar, folded, and the page does not scroll to the Today rule

#### Scenario: Few past events

- **GIVEN** 3 past events that match the filters
- **WHEN** the visitor opens the List
- **THEN** the bar reads "Show the 3 past events"

#### Scenario: Past events fail to load

- **GIVEN** the past events route fails
- **WHEN** the visitor opens the List
- **THEN** there is no bar above the list

### Requirement: Side cards are tiles below 1200px

Below 1200px the List's side cards SHALL be one short card above the list, with a tile each, side by side: "You're going" ("You went" on Past), "Calendars" and "Near you" (LAB-3823). A tile SHALL be there only when its card would show, and the card SHALL NOT show with no tile. Signed out, "Calendars" SHALL be the only tile, across the whole width.

Each tile SHALL say what is in it:

- "You're going": the next date, then how many more events there are ("Jan 14 +2"). The next date is the first of the member's events that starts today or later, on its own day; when all of them are under way, it is today. "You went" reads "2 events".
- "Calendars": how many calendars, focus areas and cities the card lists, or "None yet" with none and signed out. While the list loads, or when it failed to, it SHALL be a dash that a screen reader skips.
- "Near you": how many live and upcoming events the city has, not only the 3 listed ("5 events", "0 events"), or "Set city" with no location.

Every tile SHALL be closed when the page opens. A press SHALL open the card's content under the tiles, one at a time, and a second press SHALL close it. A tile that goes while it is open SHALL come back closed. The content SHALL be the card's own without its title: "Create a calendar" is the first line of Calendars, and "Change" is at the foot of Near you. Its event and calendar rows SHALL be at least 44px high. A tile SHALL tell assistive technology whether it is open and what it controls. A subscription made in a tile SHALL still show its toast after another tile is opened. No tile's content SHALL ask for anything more from the network than the card did. From 1200px nothing changes.

#### Scenario: One tile at a time

- **GIVEN** a signed-in member going to an event, on a 390px screen
- **WHEN** they press "You're going" and then "Near you"
- **THEN** only the Near you content shows, and a second press on "Near you" closes it

#### Scenario: The calendars fail to load

- **WHEN** the member's calendars cannot be loaded
- **THEN** the Calendars tile shows a dash, not "None yet"

#### Scenario: A long event already under way

- **GIVEN** today is Dec 29, and a member going to an event that started on Sep 4 and is still on, and to one on Jan 14
- **WHEN** they open `/events/all` on a phone
- **THEN** the "You're going" tile reads "Jan 14 +1"

### Requirement: You're going on the page

For a signed-in member going to at least one live or upcoming event, the List's Live & upcoming tab SHALL show a "You're going" card, led by a black tick, at the top of the side column from 1200px, and as a tile above the list below 1200px (LAB-3576, LAB-3823). It SHALL list up to 3 of those events, soonest first, each row with the date tile (month over day), the event name and its place as on the event's card ("Online" for an online event); a press on a row SHALL open the event. Under them a link SHALL read "See on your profile", or "All N on your profile" when there are more than 3, and lead to the member's own profile (`/members/<uid>`), where their events are listed. On Past the same card SHALL read "You went" and list the past events the member went to, most recent first. The card SHALL follow the member's "Yes, I'm going" and "Not going" made on the page. It SHALL NOT show signed out, with no such event, in Calendar, in Map or in the embed. It SHALL NOT be affected by the filters.

#### Scenario: Going to four events

- **GIVEN** a signed-in member going to 4 upcoming events
- **WHEN** they open `/events/all` on a 1440px screen
- **THEN** the side column starts with "You're going" listing the 3 soonest, and "All 4 on your profile" links to their profile

#### Scenario: Says yes from the page

- **GIVEN** a signed-in member going to no event
- **WHEN** they open an event's drawer and press "Yes, I'm going"
- **THEN** a "You're going" card with that event shows

#### Scenario: You went

- **GIVEN** a signed-in member who went to 2 past events
- **WHEN** they open Past
- **THEN** the card reads "You went" and lists both, most recent first

### Requirement: Who hosts

From 1200px, the List's side column SHALL end with a "Who hosts" card on both tabs (LAB-3576). It SHALL count, for each host, the events that start from one year before today on, past and upcoming, where it is the host or a co-host, and list the top 4 by that count (then by name), each row with the host's picture, its name and "N events" ("1 event"). The picture SHALL be the match picture for a matched host (see "Who hosts links matched hosts", LAB-3639), else the events-app logo, else a generated mark. A press on a row SHALL set the Host filter to that host alone. Under the rows, "See all contributors" SHALL lead to `/events/contributors`. The card SHALL NOT show when fewer than 2 hosts have 2 or more events in that span (the data check LAB-3571 is still open), below 1200px, in Calendar, in Map or in the embed. It counts every event, not only the filtered ones; a host may be a team, a member or a name that matches neither. It SHALL show only once past events have loaded, and SHALL NOT show while they load or when they fail to load, so it never counts the live and upcoming events alone.

#### Scenario: Frequent hosts

- **GIVEN** in the past year and upcoming: Protocol Labs hosts 6 events, Filecoin Foundation 4, IPFS Foundation 2 and five other hosts 1 each
- **WHEN** a visitor opens `/events/all` on a 1440px screen
- **THEN** "Who hosts" lists Protocol Labs 6 events, Filecoin Foundation 4 events, IPFS Foundation 2 events and one of the single-event hosts by name, with "See all contributors"

#### Scenario: Pick a host

- **WHEN** the visitor presses the Protocol Labs row
- **THEN** the address has `host=Protocol Labs` and only the events Protocol Labs hosts or co-hosts show, with its chip

#### Scenario: Too few repeat hosts

- **GIVEN** only one host has 2 or more events in the span
- **WHEN** a visitor opens the page
- **THEN** there is no "Who hosts" card

### Requirement: Who hosts links matched hosts

In "Who hosts", a host that the events API matches SHALL show its match picture in place of the events-app logo: a team's logo as the rounded square, a member's photo as a circle. A match with no picture SHALL show the events-app logo, else the generated mark. A press on the row SHALL still set the Host filter. A matched row SHALL end with an arrow link, named "Open <host> profile", that opens the profile in a new tab and does not set the filter. An unmatched row SHALL have no arrow.

#### Scenario: A matched team in Who hosts

- **GIVEN** "Protocol Labs" leads "Who hosts" and matches one team
- **WHEN** a visitor on a 1440px screen looks at the card
- **THEN** its row shows the team's logo, "Protocol Labs", its count and an arrow at the end

#### Scenario: The arrow opens the profile

- **WHEN** the visitor presses the arrow on the Protocol Labs row
- **THEN** the team's profile opens in a new tab
- **AND** the Host filter does not change

#### Scenario: The row still filters

- **WHEN** the visitor presses the Protocol Labs row outside the arrow
- **THEN** the address has `host=Protocol Labs` and only the events Protocol Labs hosts or co-hosts show

### Requirement: Who hosts counts each person once

In "Who hosts", a matched host SHALL count as its member or team (LAB-3655): namesakes linked to two profiles SHALL be two rows, and one profile under two names SHALL be one row, named as its first event names it, counted once per event. A host with no match SHALL count toward the one profile with its name; with none, or with more than one, it SHALL be a row of its own name.

#### Scenario: Two people named Kevin

- **GIVEN** Kevin (member m1) hosts 2 events and another Kevin (member m2) hosts 3
- **WHEN** "Who hosts" counts them
- **THEN** it shows two "Kevin" rows, "3 events" and "2 events", each with its own picture and profile arrow

### Requirement: Who hosts known limits

The Host filter stays by name (LAB-3655): a press on a Who hosts row SHALL set the Host filter to the row's name. So a press on either namesake row lists both people's events, and a profile linked under two names counts all its events in one row but a press lists only the events that use the row's name. Two linked people with one name in the same event SHALL reach the rail as one host, because the All Events list keeps one host per name.

#### Scenario: One team under two names

- **GIVEN** an event names the team Protocol Labs "Protocol Labs" and a later one names it "PL"
- **WHEN** the visitor presses the "Protocol Labs" row, which counts 2 events
- **THEN** the Host filter is "Protocol Labs" and the list shows only the first event

### Requirement: Host link analytics

A press on a host link SHALL record `events-host-link-clicked` with `kind` (`member` or `team`) and `surface` (`drawer` or `who-hosts`). From the drawer it SHALL also carry `event_uid` and the drawer's `source`. It SHALL NOT carry the host's name or uid. The Who hosts arrow SHALL NOT also record `events-side-card-clicked` or `events-filters-applied`.

#### Scenario: A host link in the drawer

- **GIVEN** a member opened event A from `/events/all`
- **WHEN** they press a matched team host in "Hosted by"
- **THEN** `events-host-link-clicked` is recorded with `kind` = `team`, `surface` = `drawer`, `event_uid` = A's uid and `source` = `all-events`

#### Scenario: The Who hosts arrow

- **WHEN** a visitor presses the arrow on a matched member's row in "Who hosts"
- **THEN** `events-host-link-clicked` is recorded with `kind` = `member` and `surface` = `who-hosts`
- **AND** no `events-side-card-clicked` and no `events-filters-applied` is recorded

### Requirement: The share tip

From 1024px, where Share is by the title, the first time on the page that the visitor's own change (a pill, the rail, the search, a Who hosts row) takes the applied filters from none to one or more, the page SHALL show a tip under the header's Share, once per visitor (one-time callout `events_share_tip`). It SHALL look like the header's Help callout, with "Share these events with the filters you picked." and "Got it" (LAB-3569). It SHALL show only while Share is on screen (LAB-3750: Share scrolls away with the title); scrolled away it SHALL wait, not marked seen, and show once Share is back. It replaces the share banner and records no analytics event.

#### Scenario: First filter

- **GIVEN** a visitor who has never dismissed the tip, on `/events/all` at 1440px with no filter
- **WHEN** they press the "Neurotech" pill
- **THEN** the tip shows under Share with "Got it"
- **WHEN** they press "Got it"
- **THEN** the tip goes and does not come back on a later visit

#### Scenario: First filter while Share is scrolled away

- **GIVEN** the same visitor, scrolled down so the title is out of view
- **WHEN** they press the "Neurotech" pill in the sticky head
- **THEN** no tip shows
- **AND** it shows under Share once they scroll back up to it

### Requirement: Dismissing the share tip

"Got it", Escape or opening the Share menu SHALL dismiss the share tip for good; a press elsewhere SHALL NOT. Opening Share with no tip on screen SHALL NOT mark it seen. Clearing the filters while it shows SHALL close it without marking it seen; only the visitor's next filter SHALL bring it back, not Back or Forward to an address with filters.

#### Scenario: Opening Share

- **GIVEN** the tip on screen
- **WHEN** the visitor presses Share
- **THEN** the menu "Share this view" opens and the tip goes for good

#### Scenario: Back after clearing

- **GIVEN** the tip shown after the "Neurotech" pill, then the pill pressed again (no filter)
- **WHEN** the visitor presses Back to `?focus=FA4`
- **THEN** no tip shows

### Requirement: When the share tip waits

The share tip is desktop-only. Filters in the address on landing SHALL NOT show it, nor SHALL a filter added to filters already applied. While the event drawer, a dialog or the location picker's menu (LAB-3750) is open it SHALL wait, and show once they close if filters remain; the Escape that closes the menu SHALL NOT dismiss it. Below 1024px it SHALL NOT show: a resize or rotation below 1024px SHALL hide it without marking it seen, and back at 1024px or wider it MAY show again. A first filter applied below 1024px SHALL still arm it, so it shows once the screen is 1024px or wider; only the visitor's own change from none to one or more arms it, whether or not Share is displayed at that moment. The embed SHALL have no tip.

#### Scenario: Landing with filters

- **WHEN** a visitor opens `/events/all?mode=Hybrid` and presses the "Lisbon" pill
- **THEN** no tip shows
- **WHEN** they press "Clear all" and then the "Neurotech" pill
- **THEN** the tip shows

### Requirement: Motion

From 1024px, opening the filter rail SHALL slide it in from the left in 200ms while the page's content glides over to its new place in the same time, and closing it SHALL glide the content back in 150ms, with no slide for the rail. A change of filters (a pill, the rail, a chip, "Clear all", the search), of the Live & upcoming | Past tab or of the year SHALL fade the events in over 160ms in List and Calendar; an opened event and a filter change on the Map SHALL NOT fade. The visitor's switch of view (List, Calendar, Map) SHALL fade the new view in over 150ms (LAB-3649); the address changing under the page (opening it, Back, Forward) SHALL NOT.

LAB-3649: Live & upcoming | Past's 2px underline SHALL be one line that slides to the tab pressed in 200ms, ease-in-out, with each tab keeping its size and Past its badge's room. After the Calendar's previous or next arrow is pressed with a pointer, the month or week SHALL fade in and slide 12px in from the side it lies on, over 180ms ease-out; an arrow pressed with Enter or Space, Today, a picked month, a tab and Week | Month SHALL show it in place. Week | Month SHALL use the shared sliding pill (see the pill requirement below). Week | Month SHALL turn white on hover only for a mouse. A List card SHALL shrink to 99% while pressed, in 100ms. A Map pin SHALL grow on hover only for a mouse. Who hosts' profile arrow SHALL move 2px up and right on hover, in 150ms, only for a mouse.

All of it SHALL move only by transform and opacity, a new change SHALL start from where the last one is, search typing, the filter checkboxes and the keyboard SHALL stay instant, and for a visitor who asks for reduced motion nothing SHALL move, opacity included. Under reduced motion no colour, background or shadow on the page or in the event drawer SHALL fade either, and a hover or a press SHALL move nothing: a List card SHALL not shrink, a Map pin SHALL not grow, and Who hosts' arrow SHALL stay still.

#### Scenario: Opening the rail

- **GIVEN** a visitor on `/events/all` at 1440px with the rail closed
- **WHEN** they press "More filters"
- **THEN** the rail slides in from the left and the events glide right to their new place, rather than jumping there

#### Scenario: Picking a filter

- **WHEN** the visitor presses the "Neurotech" pill in List
- **THEN** the matching events fade in

#### Scenario: Reduced motion

- **GIVEN** the visitor's system asks for reduced motion
- **WHEN** they open the rail or pick a filter
- **THEN** the rail and the events appear in place at once

#### Scenario: Switching to Map

- **GIVEN** a visitor on `/events/all` in List
- **WHEN** they press Map
- **THEN** the map fades in over 150ms

#### Scenario: Calendar arrows

- **GIVEN** a visitor on the Calendar in Month
- **WHEN** they click the next arrow
- **THEN** the next month fades in, sliding in from the right
- **WHEN** they focus the previous arrow and press Enter
- **THEN** the month before shows in place at once

### Requirement: Event drawer motion

The event drawer SHALL slide in over 250ms and out over 200ms, the page's dim under it fading on the same timing, on ease-out-quint (`cubic-bezier(0.23, 1, 0.32, 1)`) (LAB-3649). Every host of the event drawer, Home included, SHALL keep the drawer on the page while it leaves, letting a click through to the page, and then remove it. The same event opened again while its drawer is leaving SHALL open a new drawer, recorded as a new open and on the step it was asked to open on.

Every other drawer SHALL keep 300ms ease-out both ways, and its dim SHALL keep catching clicks until it has gone. In every drawer only the dim SHALL fade: the panel SHALL keep full opacity while it slides (a full-screen drawer still fades). For a visitor who asks for reduced motion every drawer SHALL be there at once and gone at once.

Previous / next pressed with a pointer SHALL keep the panel and the toolbar still and fade the content under them in, sliding 8px in from the side of travel, over 120ms; pressed with Enter or Space, the step SHALL be instant. A drawer opened again SHALL slide in afresh, whatever the last one stepped to. When the member says "Yes, I'm going" in the drawer, the check SHALL pop in from 80% with its opacity over 150ms; an event already marked going SHALL show it still. All of it SHALL move only by transform and opacity, and nothing SHALL move under reduced motion.

The drawer SHALL take no scroll lock on the page, and SHALL move no focus on opening, stepping with a pointer or closing: focus stays on what opened it, and a pointer step or close that removes the focused button leaves focus on the page. Previous / next pressed with Enter or Space SHALL keep focus in the drawer (LAB-3673): on the same button of the event stepped to, or on Close when that button is off or not shown; while that event loads, on Close. Focus the member has moved elsewhere meanwhile SHALL stay there.

#### Scenario: Next event

- **GIVEN** the drawer open on an All Events card
- **WHEN** the member clicks the next arrow
- **THEN** the next event slides in from the right under a still toolbar

#### Scenario: Next event with the keyboard

- **GIVEN** the drawer open on an All Events card from a list of three events, focus on the next arrow
- **WHEN** the member presses Enter
- **THEN** the next event shows at once and focus is on its next arrow
- **AND** on the last event of the list, where the next arrow is off, focus is on Close

#### Scenario: Close

- **WHEN** the member closes the drawer
- **THEN** it slides out over 200ms with its panel opaque, a click on the page meanwhile reaches the page, and then the drawer is gone

#### Scenario: Opened again while it leaves

- **GIVEN** the member has just closed the drawer on an event
- **WHEN** they open the same event before the drawer has gone
- **THEN** a new drawer opens on it, and the open is recorded again

### Requirement: The sliding pill of the view switches

The white of the selected tab in All Events' view switch (List · Schedule · Map), in the Calendar's Week | Month (LAB-3660) and in the Event contributors' People | Teams switch SHALL be one pill that slides to the tab pressed, in 200ms ease-in-out like the line tabs' indicator (LAB-3481; a 0.25s spring before), moving only by transform (LAB-3648). Each switch SHALL keep its own pill, its roles, names, labels, sizes and colours. For a visitor who asks for reduced motion the pill SHALL jump. A tab of All Events' view switch and of People | Teams SHALL turn white on hover only for a mouse, so a tap on a touch screen leaves no white behind; the focus ring SHALL show on every device (LAB-3673).

#### Scenario: Switch to Calendar

- **GIVEN** a visitor on `/events/all` in List at 1440px
- **WHEN** they press Calendar
- **THEN** the white pill slides from List to Calendar, and the Calendar opens as before

### Requirement: Event contributors motion

On `/events/contributors` the first 12 cards SHALL fade in and rise 8px over 200ms, 25ms apart, on the first paint and on each People | Teams switch; later cards SHALL show at once, and so SHALL every card a filter or the search brings (LAB-3648). The server's HTML SHALL show the cards without waiting for the page's script. A card SHALL shrink to 98% while pressed.

A chip SHALL scale in from 95% and fade in over 150ms and fade out over 120ms while the chips after it slide over in 200ms. The empty state SHALL fade in over 150ms. On All Events each contributors tile's pictures SHALL fade in and rise over 300ms, 20ms apart, the first time the tile scrolls into view; a tile SHALL lift on hover only with a mouse. All of it SHALL move only by transform and opacity, and nothing SHALL move for a visitor who asks for reduced motion.

#### Scenario: Cards on a tab switch

- **GIVEN** a visitor on People at 1440px
- **WHEN** they press Teams
- **THEN** the first 12 team cards rise in one after the other, and the rest are there at once

#### Scenario: A filter swaps the cards in place

- **WHEN** the visitor ticks Hosts
- **THEN** the cards change with no entrance

#### Scenario: Reduced motion on the contributors page

- **GIVEN** the visitor's system asks for reduced motion
- **WHEN** they open `/events/contributors` and switch to Teams
- **THEN** the cards and the pill appear in place at once

### Requirement: The Event contributors page

`/events/contributors` SHALL show "Event contributors": the members (People) and the teams (Teams) who hosted, spoke at or sponsored an event, counted over all time, in the API's order (LAB-3646). People SHALL open by default and Teams on `?tab=teams`; switching SHALL write or drop `tab` without a new history entry, and the tab on show SHALL always be the address's, after Back too. From 1024px a People | Teams switch shows the counts; below, the filter bar's "Show:" menu. The page is public.

#### Scenario: Open Teams from a link

- **WHEN** a visitor opens `/events/contributors?tab=teams`
- **THEN** only team cards show, with "N teams" above them

#### Scenario: Back to Teams

- **GIVEN** a visitor on Teams who opened a team
- **WHEN** they press Back
- **THEN** Teams shows again at `/events/contributors?tab=teams`

#### Scenario: Switch to People

- **GIVEN** a visitor on Teams
- **WHEN** they press People
- **THEN** only people show, and the address is `/events/contributors` with no `tab`

#### Scenario: The list can't load

- **GIVEN** the contributors API fails
- **WHEN** a visitor opens `/events/contributors`
- **THEN** the app's error state shows

#### Scenario: While the list loads

- **GIVEN** the contributors list is slow to arrive
- **WHEN** a visitor opens `/events/contributors`, by a link or by its address
- **THEN** the page's own frame shows at once: the filter rail's shape on the left from 1024px, Back, "Event contributors" and its lede in the content column, the People | Teams switch (from 1024px) or the phone filter bar (below), the result line and card-shaped tiles (people's or teams', as the address's tab), each where the page puts it, so nothing moves when the list lands (LAB-3668)
- **AND** the tiles' shimmer stops for a visitor who asks for reduced motion

### Requirement: Event contributors filters

The rail SHALL hold a search ("Name, team or city" on People, "Team or city" on Teams) over name, a person's role and team, and city; then Contributed as (Hosts, Speakers, Sponsors), Focus area (the four areas by name and colour, in the pills' order) and Region (Europe, North America, Asia-Pacific, Latin America, Africa & Middle East). Every option SHALL show its count over the tab's list; one with 0 SHALL NOT show unless selected (ticked on the other tab): then it stays, by name, with 0. A section with no options SHALL NOT show, in the desktop rail and the phone sheet; the search always does.

#### Scenario: A focus area narrows Teams

- **GIVEN** the Teams tab
- **WHEN** the visitor ticks "Neurotech" under Focus area
- **THEN** only teams with a Neurotech event show, and a "Neurotech" chip is above them

### Requirement: Event contributors results and chips

Values inside one filter widen the list (any of them); filters together narrow it. Applied values SHALL show above the results as chips that remove one value, with "Clear all"; the search has no chip. A line SHALL say how many match ("N people", "1 person", "N teams", "1 team"). With none, it SHALL say "No people match." or "No teams match." with "Clear filters". The filters are not in the address, and leaving the page clears them.

#### Scenario: A selected option the other tab has none of

- **GIVEN** a visitor on People who ticked "AI & Robotics", and no team has an AI & Robotics event
- **WHEN** they switch to Teams
- **THEN** Focus area still lists "AI & Robotics", ticked, with 0, until they untick it

#### Scenario: Nothing matches

- **WHEN** the visitor's filters match nobody on People
- **THEN** the page says "No people match. Clear filters", and "Clear filters" brings every person back

### Requirement: Event contributor cards

Each card SHALL link to the member's or the team's profile and show the photo (round) or logo (square), with the default avatar or team logo when there is none; the name; for a person "Role · Team", the role or the team alone when one is missing (a placeholder such as "--" counts as missing), and no line when both are; the city with a pin, when known; the focus areas with their colours; the roles with a count over 0 ("Host · Speaker · Sponsor").

#### Scenario: A person with no team

- **GIVEN** a person with the role "Researcher" and no team
- **WHEN** a visitor sees their card
- **THEN** the line under the name reads "Researcher"

### Requirement: Event contributor card foot

The card's foot SHALL show the number of distinct events ("1 event", "N events") and the last event's city ("Last: Lisbon", "Last: Online" for an online event). When that event has not started yet it SHALL read "Next: …". With no event, or one that is not online and has no city or the catch-all "Others", that part SHALL NOT show.

#### Scenario: A coming event

- **GIVEN** a person whose latest event starts next month in Tokyo
- **WHEN** a visitor sees their card
- **THEN** the foot reads "Next: Tokyo"

### Requirement: Event contributors tiles on All Events

Under the events in the List view (Live & upcoming and Past), All Events SHALL show "Event contributors" with two tiles, Teams then People (LAB-3646). Each SHALL show a mosaic of the first four with a logo or photo (API order), a line, "N teams · M hosted an event" or "N people · M hosted an event", and open `/events/contributors?tab=teams` or `/events/contributors`. The counts load after the page; the section SHALL NOT show while they load, when they fail, in Calendar, in Map or in the embed.

#### Scenario: Reach Teams from All Events

- **WHEN** a visitor on `/events/all` in List presses the Teams tile
- **THEN** `/events/contributors?tab=teams` opens

### Requirement: Event contributors analytics

The contributors page and tiles SHALL record `events-contributors-tab-changed` with `tab` when the visitor switches People | Teams; `events-contributors-filter-applied` with `key` (`search`, `role`, `focus` or `region`), `count` (the values it now holds, 0 when cleared) and `tab`, for each filter change from the rail or a chip, never with the search text; "Clear all" (chips, rail or phone sheet) and "Clear filters" (empty state or phone sheet) record it once for each filter that was set, with `count` = 0; `events-contributors-card-clicked` with `tab`; and `events-contributors-tile-clicked` with `tile` (`people` or `teams`).

#### Scenario: A region picked

- **WHEN** the visitor ticks Europe on People
- **THEN** `events-contributors-filter-applied` is recorded with `key` = `region`, `count` = 1 and `tab` = `people`

### Requirement: A view of focus areas and cities has a header

With event calendars on (LAB-3666), the List SHALL show a header above the list whenever focus areas or cities are picked, except one city alone (it keeps the city header). Its back button ("← All focus areas", "← All cities", or "← All events" for both) SHALL clear focus areas and cities and keep the other filters. Its title SHALL be the first focus area, "+N" for the others, then "in" and the cities alike, "+N" showing the rest in a tooltip. With the flag off, no such header SHALL show.

#### Scenario: A combination

- **GIVEN** `/events/all?focus=FA3|FA1&city=Lisbon|Berlin` with calendars on
- **WHEN** the page loads
- **THEN** the title reads "AI & Robotics +1 in Lisbon +1", with "Save as calendar" and no "Subscribe"

### Requirement: One focus area's header

The view header for one focus area SHALL also show the area's cover, what it covers, and "Open <area>'s page" (to `/events/calendars/focus-areas/<slug>`). Every view header's meta line SHALL be as on the city header: the count and the date span.

#### Scenario: One focus area

- **GIVEN** `/events/all?focus=FA3` with calendars on
- **WHEN** the page loads
- **THEN** the header reads "AI & Robotics" with no "Subscribe" (LAB-3808), its description, "2 live & upcoming events" and "Open AI & Robotics's page"

### Requirement: Save as calendar on the headers

With event calendars on, a header for one focus area or one city SHALL have neither "Subscribe" nor "Save as calendar" (LAB-3808): one subscribes in "Your calendars" or on the calendars pages, not beside the filters. A header for two or more SHALL have "Save as calendar", or "Saved as <name>", a link to the calendar's page, when a calendar the member made has the same focus areas and cities (order and case ignored) and no hosts or topics. Signed out, "Save as calendar" SHALL open the sign-in prompt. The behaviour of the calendar modal is in the event-calendars spec.

#### Scenario: Already saved

- **GIVEN** the member made a calendar of Digital Human Rights and AI & Robotics, nothing else
- **WHEN** they open `/events/all?focus=FA1|FA3`
- **THEN** the header shows "Saved as <name>", linking to `/events/calendars/<uid>`

### Requirement: Your calendars on the page

With event calendars on, the List SHALL show a "Your calendars" card on both tabs, after "You're going", in the side column from 1200px, and as the "Calendars" tile above the list below (LAB-3823). It SHALL NOT show in the embed. It SHALL list the calendars the member made (newest first, a lock on a Private one), then the focus areas, the cities and other members' calendars they subscribe to, each with its number of live and upcoming events ("1 event", "3 events"), counted as All Events counts them.

#### Scenario: Rows in order

- **GIVEN** a member who made a Private calendar and subscribes to Neurotech and Berlin
- **WHEN** they open `/events/all`
- **THEN** "Your calendars" lists the calendar with a lock, then Neurotech, then Berlin, each with its count

### Requirement: Your calendars rows and links

In "Your calendars", a calendar or focus area row SHALL open its page; a city row SHALL set the City filter to that city alone, marked while it is the only city picked. "Create" beside the card's title (named "Create a calendar" to assistive technology) SHALL open the calendar modal, and "Browse calendars", the card's main button at its foot, SHALL lead to `/events/calendars`; both SHALL show in every state (LAB-3808). With nothing made or subscribed to, or signed out, the card SHALL say "No calendars yet. Subscribe to one to get notified about its new events and changes." while calendars notify, whether calendars email or not (LAB-3751, "Calendar notifications switch" in the event-calendars spec; unlike the other calendar texts, this line names no weekly email), else "Subscribe to a focus area or a city, or create your own calendar."; when the list fails to load, or the switch is unknown, it SHALL say the latter. While the list loads, the card SHALL show no line; a list that loaded once SHALL stay when a later read fails. Signed out, "Create" SHALL open the sign-in prompt.

#### Scenario: Signed out

- **WHEN** a visitor opens `/events/all` signed out
- **THEN** "Your calendars" shows the empty line, the four focus areas, "Browse calendars" and "Create", and "Create" opens the sign-in prompt
- **AND** the page does not call the calendars API

### Requirement: Focus areas to subscribe to in Your calendars

With nothing made or subscribed to, or signed out, "Your calendars" SHALL list the four focus areas under its line (LAB-3808), in the portal's order, each with its colour, its number of live and upcoming events (0 too), a link to its page and a small, grey-outlined "Subscribe" ("Browse calendars" is the card's main button). They SHALL NOT show while the member's list loads, or when it fails to load, and SHALL go as soon as the member has one calendar. Signed out, "Subscribe" SHALL open the sign-in prompt and subscribe to nothing, then or after signing in.

Since the pressed row goes at the press, a second click within 500ms and 24px of the first SHALL do nothing, wherever on the page it lands, nor SHALL a second key press within 500ms, or Enter held down, open the new row; and the focus SHALL move to the new row, or back to that area's "Subscribe" when the API refuses, unless the member moved it meanwhile.

#### Scenario: The first subscription

- **GIVEN** a signed-in member with no calendars
- **WHEN** they press "Subscribe" on Neurotech in "Your calendars"
- **THEN** the four areas go, "Your calendars" lists Neurotech, and a toast says "You're subscribed to Neurotech."

#### Scenario: The API refuses

- **WHEN** that subscription is refused
- **THEN** the four areas are back and a toast says "Could not update your calendars. Try again."

#### Scenario: A double press

- **WHEN** the member double-clicks "Subscribe" on Neurotech, or presses Enter on it twice
- **THEN** they are subscribed to Neurotech and stay on the page

### Requirement: Save as calendar beside the chips

With event calendars on, the applied filter chips SHALL, when one of them is not a focus area or city, end with "Save as calendar" after "Clear all" when a focus area, city, host or topic is applied. It SHALL open the calendar modal with those four filters picked (signed out: the sign-in prompt). It SHALL NOT show for filters a calendar cannot keep (search, mode, access, going, featured) alone. Focus areas and cities alone have no "Save as calendar" beside their chips: their view header has it.

#### Scenario: Saving a host's events

- **GIVEN** `/events/all?host=PL%20Venture`
- **WHEN** the member presses "Save as calendar" beside "Clear all"
- **THEN** the calendar modal opens with PL Venture on

### Requirement: The header says who runs the events

The header's description SHALL read "Meetups, conferences and workshops, run by N teams and N people", with a forward arrow after the last link (LAB-3654). N SHALL be the Event contributors totals that the List's tiles show. "N teams" SHALL open `/events/contributors?tab=teams` and "N people" SHALL open `/events/contributors`. A count of 1 SHALL read "1 team" or "1 person". It SHALL be the same for signed-in and signed-out visitors.

A count of 0 SHALL drop its link, and the arrow SHALL follow the link that is left. When the counts did not load, or both are 0, the description SHALL be "Meetups, conferences and workshops." with no links. The counts SHALL be read on the server with the page's events; the page SHALL wait at most 1 second for them, and a failed or slower read SHALL NOT hold or break the page. When the server had no counts in time, the browser SHALL fill the links in from the same read the Event contributors tiles make, so the two always agree; until it answers, or when it fails too, the description SHALL be the short sentence.

#### Scenario: Both counts

- **GIVEN** 67 teams and 130 people in Event contributors
- **WHEN** a visitor opens `/events/all`, signed in or out
- **THEN** the header reads "Meetups, conferences and workshops, run by 67 teams and 130 people" with the arrow after "130 people"
- **AND** "67 teams" opens `/events/contributors?tab=teams` and "130 people" opens `/events/contributors`

#### Scenario: One of each

- **GIVEN** 1 team and 1 person in Event contributors
- **WHEN** a visitor opens `/events/all`
- **THEN** the header reads "Meetups, conferences and workshops, run by 1 team and 1 person"

#### Scenario: No teams

- **GIVEN** 0 teams and 12 people in Event contributors
- **WHEN** a visitor opens `/events/all`
- **THEN** the header reads "Meetups, conferences and workshops, run by 12 people" with the arrow after "12 people"

#### Scenario: Contributors fail to load

- **GIVEN** `GET /v1/irl/contributors` fails, or has not answered after 1 second
- **WHEN** a visitor opens `/events/all`
- **THEN** the page shows the events
- **AND** the header reads "Meetups, conferences and workshops." with no links

### Requirement: Header contributor link analytics

A press on "N teams" or "N people" in the header SHALL send the PostHog event `events-lede-contributors-clicked` with `tab` set to `teams` or `people`.

#### Scenario: A press on the teams link

- **WHEN** a visitor presses "67 teams" in the header
- **THEN** PostHog gets `events-lede-contributors-clicked` with `tab: 'teams'`
