## Why

[LAB-3480](https://linear.app/protocollabs/issue/LAB-3480): the event drawer said "Copied" and sent its event on a refused copy. The Embed dialog used an error toast. Both had their own copied timers.

## What changes

- DrawerToolbar and EmbedModal use `useCopyToClipboard` and `CopyStatus`: 2 s, "Copy failed", and a polite live region.
- A refused Copy code selects the embed code and shows "Press Ctrl+C or ⌘C to copy it.". The Embed buttons stay text only.
- The copied links, the code and the events do not change. `event-drawer-link-copied` now goes out only when the copy succeeds.
- The text of the drawer toolbar, the Embed dialog and the events list in the events spec now says this.
- Out of scope: other copy controls, AI Search, FAQs, logs, tokens, auth, access rules and Figma.
