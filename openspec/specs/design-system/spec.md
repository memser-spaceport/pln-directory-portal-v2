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

### Requirement: A menu copy item keeps the menu open

A copy item in a Share menu SHALL show the menu's green tick and "Link copied" for 2 seconds, and the menu SHALL stay open. A refused copy SHALL say "Copy failed" with the link icon, and the menu SHALL stay open.

#### Scenario: Copy link in a Share menu

- **GIVEN** the open Share menu of a news story, a job (Refer) or an owned job row
- **WHEN** the member presses "Copy link"
- **THEN** the item says "Link copied" with a green tick, or "Copy failed" with the link icon, and the menu stays open
- **AND** the share event goes out only when the copy succeeds

### Requirement: Tab rows slide one indicator

A tab row SHALL be the shared `common/Tabs` (LAB-3481), or `ui/PillSwitch` on Events (LAB-3648). One indicator SHALL slide to the selected tab in 200ms. With reduced motion it SHALL move at once. A tab row SHALL NOT swap a border or a background on the selected tab. The row SHALL be a named tab list. Only the selected tab SHALL be in the Tab order; the arrow keys SHALL move focus, and Enter, Space or a click SHALL select. These rows use it: AI Apps feedback Received | Given, Agent session Overview | Chat, and the settings step tabs (member settings, manage members, manage teams).

#### Scenario: Selecting Given

- **GIVEN** the AI Apps feedback page on Received
- **WHEN** the member clicks Given
- **THEN** the line slides from Received to Given, and the page opens Given
- **AND** with reduced motion on, the line moves at once

#### Scenario: A settings step with an error

- **GIVEN** a settings step with a field error
- **WHEN** the step tabs show
- **THEN** the step name is red, and the line under it is red when it is selected

### Requirement: The page does not shift sideways when its scrollbar comes and goes

`body` is the page's scroll container (`html` and `body` are 100dvh tall). `body` SHALL reserve a stable scrollbar gutter (`scrollbar-gutter: stable`), so the content keeps the same width and x on a page that scrolls, a page that does not, and while a list swaps between a skeleton and a short result. `html` SHALL have no scrollbar gutter, because a gutter on both shows two strips (LAB-3650). Every page scroll lock (`Modal` `lockScroll`, `MobileDrawer`, the founder guides drawer, the projects and demo-day filter drawers, the mobile `DateRangePicker`, the fullscreen team news archive, the alignment-assets feedback form, the give-kudos modal and the mobile filter sheet `MobileFilterWrapper`) SHALL hide overflow on `body`, not on `html`, so the one gutter stays where the scrollbar was. These locks SHALL share one counted lock (`lockBodyScroll` in `utils/body-scroll-lock.ts`, or `useBodyScrollLock`): the first lock saves `body`'s inline overflow, gutter and padding, and only the last unlock puts them back, so overlapping locks may end in any order or in one render. Without `scrollbar-gutter` support, the lock SHALL pad `body` by its scrollbar's width instead.

#### Scenario: A short result and back

- **GIVEN** a browser with classic (non-overlay) scrollbars
- **WHEN** the member filters a long list to a short result, and back
- **THEN** the page content keeps the same x, and the right edge shows one gutter strip in both states

#### Scenario: A drawer or modal locks the page

- **WHEN** a drawer or a `lockScroll` modal opens over a page, and closes
- **THEN** the page behind does not scroll and does not shift, and there is never more than one gutter strip

#### Scenario: Two locks end out of order

- **GIVEN** two `lockScroll` modals are open, one over the other
- **WHEN** the lower one closes first (or both close in one render), and then the other
- **THEN** the page stays locked while either is open, and scrolls again after the last one closes

#### Scenario: The mobile filter sheet locks body, not html

- **GIVEN** the mobile filter sheet (`MobileFilterWrapper`, a Base UI dialog) on Members, Teams, Deals, AI Apps, All Events or Jobs
- **WHEN** the member opens it and wheels over the scrollbar strip, the backdrop or the sheet
- **THEN** the page behind does not move: the sheet takes the counted `body` lock, and its dialog runs with `modal="trap-focus"` so Base UI's own lock never changes `html`
- **AND** focus stays trapped in the sheet, and Escape, a backdrop press, X and Apply filters still close it

### Requirement: One skeleton sweep

Page skeletons built from `components/common/skeleton` (`Bone`, `Sweep`, `skeletonSurface`, `FilterRailSkeleton`) SHALL use the one shared sweep: a light band that moves across with `transform` only, 1600ms per pass, linear, for ever, from one `@keyframes` (`skeletonSweep`). A card tile or the filter rail SHALL carry one sweep across its whole surface; a bone on the page background carries its own. No page skeleton SHALL define its own shimmer, animation or transition. Under reduced motion there SHALL be no sweep; the bones stay still. The members, teams and projects pages use it (LAB-3658); the generic loaders (`ContentPanelSkeletonLoader`, `FiltersPanelSkeletonLoader`, `CardsLoader`, `ListLoader`) are unchanged.

#### Scenario: Reduced motion

- **GIVEN** a viewer with reduced motion on
- **WHEN** a members, teams or projects skeleton shows
- **THEN** its bones show with no moving band

### Requirement: The legacy view tabs slide their underline

`components/ui/tabs/Tabs` SHALL render its row with `PillSwitch` (LAB-3481). The active tab's 2px underline SHALL be the pill, drawn as a line, so it slides to the tab pressed. The row SHALL be a group of toggle buttons with an accessible name: "Teams to show" on Teams, "Asks to show" on a team's asks and "Applicants to show" on a team's applicants. The tabs SHALL keep their names, counts, end adornments, the error colour on the active tab, the primary and secondary looks and the content after the row. Every press SHALL call the caller, the active tab's too.

#### Scenario: Switching to Following on Teams

- **WHEN** the member presses Following in "Teams to show"
- **THEN** the underline slides from All to Following
- **AND** Following is pressed and All is not

### Requirement: A label swap keeps the control's width

The labels SHALL share one grid cell in `common/TextSwap` (LAB-3481). The control SHALL reserve the width of its longest label. The next label SHALL slide up in 220ms. The previous label SHALL slide down in 220ms. With reduced motion the labels SHALL fade. Only the active label SHALL be visible to assistive technology.

`FollowButton`, a labelled `CopyButton`, the digest Copy link, and the team "I'm interested" button SHALL use this component. Copy SHALL keep the two-second state from LAB-3480. The digest SHALL announce "Link copied". Icon-only controls SHALL stay icon-only.

#### Scenario: Following a team

- **WHEN** the member presses Follow
- **THEN** the control shows Following and keeps its width
- **AND** Unfollow shows only after the pointer leaves and returns
- **AND** the accessible name starts with the visible label

### Requirement: Tab rows and pill switches slide the same way

The indicator of `common/Tabs` and the pill of `ui/PillSwitch` SHALL slide to the option pressed in 200ms, ease-in-out (LAB-3481). `PillSwitch` SHALL use `TAB_INDICATOR_SLIDE` from `components/common/Tabs/indicatorMotion.ts`. `Tabs.module.scss` SHALL use the same duration and easing. With reduced motion the pill SHALL jump. Each switch SHALL keep its own pill, roles, labels and keyboard behavior.

The Husky prompt topics SHALL use `PillSwitch` with a blue underline. Topic selection SHALL still report the selected topic, including a repeat press.

The Alignment Assets profile SHALL use `PillSwitch` for Balance History and Snapshot history. Balance History SHALL remain the default.

The Updates switch (All / Unread / Read) in the header panel and on the Home Recent updates section SHALL use `PillSwitch`. Its white pill SHALL slide to the view pressed. It SHALL stay a tablist named "Filter updates" and keep the unread count in the Unread tab.

#### Scenario: Switching the Updates view

- **WHEN** the member presses Read in the Updates panel
- **THEN** the white pill slides from the selected tab to Read
- **AND** the Unread tab keeps its count

#### Scenario: Switching the All Events view

- **WHEN** the visitor presses Map in List · Schedule · Map
- **THEN** the white pill slides to Map in 200ms, ease-in-out, as the line tabs' underline does

#### Scenario: Switching the Trust Holdings NAV view

- **WHEN** the visitor presses Table View in the "NAV view" group (Monthly Graph | Table View)
- **THEN** the white pill of `PillSwitch` slides to Table View
- **AND** the buttons stay toggle buttons with `aria-pressed`

#### Scenario: Saving a Demo Day team

- **WHEN** the member selects Save or Unsave on a Demo Day team card
- **THEN** the control changes its label and bookmark icon but keeps its width
- **AND** the icon-only job bookmark stays icon-only

### Requirement: Reduced motion on shared surfaces

For a visitor whose system asks for reduced motion (`prefers-reduced-motion: reduce`), these shared surfaces SHALL NOT move (LAB-3673). The Contact support dialog (Help > Contact support) SHALL show at once and close at once, with no fade or scale. In the search dialog (`application-search`) a section's chevron SHALL turn and its panel SHALL open and close at once, and the loading animation SHALL show its first frame, standing still. The PLAA banner carousel at the top of the alignment-asset pages SHALL stay on its first slide and SHALL NOT rotate by itself; its dots SHALL still change the slide. With reduced motion off, each surface SHALL move as before: the Contact support dialog fades and scales in and out over 200ms, a search section's chevron turns over 200ms and its panel over 300ms, the loading animation plays, and the carousel goes to the next slide every 8 s.

#### Scenario: The PLAA carousel under reduced motion

- **GIVEN** a viewer with reduced motion on, on an alignment-asset page with two banner slides
- **WHEN** 8 s pass
- **THEN** the first slide stays
- **AND** when the viewer presses the second dot, the second slide shows and stays

#### Scenario: Contact support under reduced motion

- **GIVEN** a viewer with reduced motion on
- **WHEN** they open Help > Contact support, then close it
- **THEN** the dialog shows at once with no fade or scale, and goes at once

#### Scenario: The search dialog under reduced motion

- **GIVEN** a viewer with reduced motion on
- **WHEN** the search is loading, then they open or close a result section
- **THEN** the loading animation is still, and the panel and its chevron change at once

### Requirement: Applied filters are one row of removable chips

A list that shows its applied filters SHALL use `AppliedFilterChips` (`components/common/filters`): one chip per filter, named "Remove filter <label>", in a group named "Applied filters", with "Clear all" from two chips, or from the number the page sets. From 1024px, where the filter rail is on screen with its own Clear All, the row SHALL NOT show "Clear all", and its room goes to the chips (LAB-3820); both SHALL clear the same filters. After a chip is removed, the focus SHALL move to the chip in its place, or to the last chip when there is none, unless the viewer has moved the focus elsewhere (LAB-3819).

A page MAY instead keep every chip whole on one line that scrolls sideways (`isScrolling`), and MAY put a control of its own after "Clear all" (`extra`); All Events does below 1024px (LAB-3823).

A list whose count scrolls out of sight SHALL head its results with `AppliedFiltersBar` (`components/common/filters`), which holds the count and these chips and sticks under what is already stuck at the top of the screen (LAB-3820). Its chips SHALL stay on one line: a label over 240px shortens, and the chips that do not fit fold into "+N", which unfolds them in place and folds them back with "Show less". A press on a chip or "Clear all" while the bar is stuck SHALL bring the list back to its start. After the last chip, or "Clear all", the focus SHALL move to the list. The count SHALL be the one of the list on screen, dimmed while a new list loads. Screen readers SHALL hear it when the list changes, not when the bar comes in on scroll. The first paint SHALL already hold the bar for the filters in the URL, its chips at their own width and the row cut off at its end until the fit is known.

Below 640px the bar SHALL be two lines at rest (the count, then the chips) and one line while stuck: the count, the chips that fit, "+N", and "Clear all" only where it fits. When not one chip fits, "+N filters" SHALL stand alone. The list SHALL NOT move when the bar changes between the two. Unfolded, the bar MAY be taller, up to the height of the screen under what is stuck above it; past that its chips SHALL scroll, so "Show less" can be reached.

The bar and the chips SHALL move only by opacity, transform and colour, with the values in `components/common/filters/_appliedMotion.scss`. A bar with no chips SHALL fade in and drop 4px in 150ms as it sticks, and leave in 100ms. The line under a stuck bar SHALL fade in 150ms. A pressed chip, "+N" or "Show less" SHALL scale to 0.97; hover colours SHALL change in 150ms, for a mouse only. The chips "+N" shows SHALL fade in together in 150ms; folding back is at once. A removed chip, the number in the count and the bar's ordinary sticking SHALL NOT animate. Nothing SHALL move on the first paint or with reduced motion.

#### Scenario: Ten filters on a phone

- **GIVEN** a phone 390px wide and a list with ten filters
- **WHEN** the viewer scrolls down the list
- **THEN** the stuck bar is one line with the count, the chips that fit and "+N", and the list has not moved

#### Scenario: The rail is on screen

- **GIVEN** a screen 1440px wide and a list with three filters
- **THEN** the row shows the three chips and no "Clear all"
- **WHEN** the viewer presses Clear All in the rail
- **THEN** the chips go and the focus stays on the rail's button

#### Scenario: A keyboard user removes two filters

- **WHEN** the applied filters are "AI", "DeFi" and "Web3" and the viewer presses Enter on "DeFi"
- **THEN** "DeFi" leaves the row and "Web3" has the focus

#### Scenario: The last chip in the row is removed

- **WHEN** the viewer removes the last of several chips
- **THEN** the chip before it has the focus
