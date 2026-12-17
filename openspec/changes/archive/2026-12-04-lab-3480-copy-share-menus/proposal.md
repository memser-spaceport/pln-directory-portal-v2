## Why

[LAB-3480](https://linear.app/protocollabs/issue/LAB-3480): the Share menus had their own copied timers (1.5 s), "Link copied!" and no failed state.

## What changes

- NewsShareMenu, ReferMenu and RoleOwnerMenu use `useCopyToClipboard`: "Link copied" for 2 s, "Copy failed", a polite live region, and the menu stays open.
- The share links and the share events do not change. The copy event goes out only when the copy succeeds.
- Out of scope: other copy controls, invite links and codes, access rules, auth and the token reveal.
