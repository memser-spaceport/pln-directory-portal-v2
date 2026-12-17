# Spec Delta

## ADDED Requirements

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

Picking a suggestion, with a press or with the arrows and Enter, SHALL put its directory name in that row's name field, clear that field's message, close the list and keep the focus in the field. It SHALL NOT change any email and SHALL NOT send the form. Escape, leaving the field or a press outside SHALL close the list. Only one suggestion SHALL be highlighted: a pointer moving over a row SHALL move the highlight to it, and the arrows SHALL scroll the list to keep it in view.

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

A row's suggestions SHALL leave out every name already in the form's other host rows, compared trimmed and in any case. A row's own text SHALL NOT leave out a suggestion.

#### Scenario: A co-host already named

- **GIVEN** the host is "Protocol Labs"
- **WHEN** the visitor types "Proto" in a co-host name
- **THEN** "Protocol Labs" is not suggested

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
