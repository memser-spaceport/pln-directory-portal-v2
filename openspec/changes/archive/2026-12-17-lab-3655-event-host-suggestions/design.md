## Context

The venue field already has a suggestion combobox (`VenueField.tsx`). The host name is a react-hook-form `FormField` registered as `hostName`; co-host names are plain inputs written through `setValue('coHosts', ...)`. There is no Figma for this list.

## Decisions

### D1. One `HostNameField` with a render prop

`HostNameField` owns the lookup, the list and the keyboard, and hands the input its combobox props plus an `onType(text)` callback. The host row keeps its `FormField` (still registered as `hostName`; `onType` runs from the register `onChange` rule), and each co-host row keeps its plain input. A pick calls `onPick(name)`: the host row does `setValue('hostName', name, { shouldDirty: true })` and clears its message; a co-host row goes through the existing `change()`, which also clears that row's message.

### D2. The lookup

`searchHosts` asks nothing under 2 characters (code points, as the API counts) and drops malformed items (unknown kind, no uid, no name; an empty image becomes null; a team never has a team line). `useHostSuggestions` mirrors `usePlaceSuggestions`: key `[EVENT_HOSTS, text]`, `keepPreviousData`, 60 s `staleTime`, no retry. The component shows an answer only when it is for the text in the field and is not a placeholder, so an answer for older text never shows. The 300 ms pause keeps the calls under the API's limit of 10 per second.

### D3. Design calls (no Figma; Polina to review)

- The list reuses the venue list's box, shadow, 4px padding and the brand-soft active row.
- Row: 24px picture, 8px gap, 8px 10px padding, min height 40px, 44px under 640px.
- Picture: 24px (the drawer's matched-host picture is 20px; the row here is taller, so this is not taken from it). Shapes as in the drawer: a member's photo is round with `object-fit: cover`; a team's logo is a square with 4px corners and `contain` on white, with a hairline border. With no image, the generated mark (`getDefaultAvatar(name)`), as the drawer does. The backend report suggested initials; the drawer has no initials, so the mark wins. The picture is pinned to the top of the text (`align-self: flex-start`, 6px down, which is where `center` puts it in a two-line row), so in a row whose name or team wraps it stays beside the name (designer review).
- Text: the name at 14/20 weight 500; the second line at 12/16 in `--foreground-neutral-secondary` (#455468, 7:1 on white). Long names wrap, as venue suggestions do; no ellipsis.
- Motion: the list fades in from 4px above over 150 ms on ease-out-cubic, with no exit; nothing moves under reduced motion.
- One highlight (tl-3655, 2026-12-17): as in the venue list, a pointer moving over a row makes it the active row (mousemove only: a key-driven scroll that brings a row under a resting pointer fires mouseover without a move, and must not take the highlight; review-3655a), and the arrows go on from there. There is no separate CSS hover colour, so a hovered row and a keyboard row are never lit together.
