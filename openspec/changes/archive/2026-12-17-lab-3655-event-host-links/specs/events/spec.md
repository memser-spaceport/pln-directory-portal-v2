## ADDED Requirements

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

### Requirement: Hosted by shows each person once

The drawer's "Hosted by" SHALL show a matched host once per member or team, so namesakes both show, each linking to their own profile, and one profile named twice shows once (LAB-3655). A host with no match SHALL be left out when a matched host has its name (any case), in either order, or an earlier unmatched host has it. Preview and the edit page's summary SHALL draw the form's linked rows the same way, with pictures. The All Events lists SHALL keep one host per name, as before.

#### Scenario: Two people with one name

- **GIVEN** an event hosted by "Ada Lovelace" linked to member m1 and co-hosted by "Ada Lovelace" linked to member m3
- **WHEN** a visitor opens it in the drawer
- **THEN** "Hosted by" shows "Ada Lovelace and Ada Lovelace", linking to m1 and to m3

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

## MODIFIED Requirements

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
