# runtime-platform Specification

> Added by LAB-2947 (2026-10-22). Runtime facts live in AGENTS.md; this spec is the contract for which Node release each environment serves and the no-regression bar for changing it.

## Purpose

Defines which Node.js runtime the v2 directory app is built, tested and served on in each environment. It also sets the no-regression bar that any runtime change must clear before it reaches production.

## Requirements

### Requirement: Supported, patched Node 22 runtime in every environment

The app SHALL be built and served on Node.js 22 at 22.23.4 or later. This applies to the feature-env container image, Vercel previews, dev, staging and production. No environment SHALL serve the app on an end-of-life Node release or on a Node 22 release older than 22.23.4.

#### Scenario: Feature-env container

- **GIVEN** a feature env is deployed from this repository's container image
- **WHEN** an operator runs `node -v` inside the running app container
- **THEN** it prints a version that is `v22.23.4` or a later `v22.x` release

#### Scenario: Vercel deployment

- **GIVEN** a Vercel preview, dev, staging or production deployment built from a commit with this change
- **WHEN** an operator reads that deployment's build log
- **THEN** the log shows the build used Node.js 22.x
- **AND** the log has no warning that the Node version will auto-upgrade to a new major

### Requirement: One declared Node version shared by local, CI and image builds

The repository SHALL declare one Node 22 release, and local development, the Jest CI check and the container image SHALL all use it. The declared major SHALL satisfy the package's `engines.node` range.

#### Scenario: CI uses the declared release

- **GIVEN** the repository declares Node 22.23.4
- **WHEN** the Jest coverage check runs on a pull request
- **THEN** the job's Node runtime is v22.23.4
- **AND** dependency install shows no `EBADENGINE` warning about the Node version

#### Scenario: Wrong major used locally

- **GIVEN** a developer runs Node 20 or Node 24
- **WHEN** they run `npm ci`
- **THEN** npm warns that the Node version does not satisfy the package's engines range

### Requirement: Runtime change causes no regression

A Node runtime change SHALL NOT reach production unless the lint, Jest, build and smoke-check results on the new runtime match the results on the old runtime for the same commit of `develop`. A check that fails only on the new runtime blocks the change. A check that fails on both runtimes is recorded but does not block.

#### Scenario: Same results before and after

- **GIVEN** the baseline results for lint, Jest and build on the old runtime
- **WHEN** the same commands run on Node 22.23.4
- **THEN** the set of passing and failing checks is identical

#### Scenario: Main pages still render with live data

- **GIVEN** the app runs on the new runtime against the dev Directory API
- **WHEN** a visitor opens the home, members, teams, projects, events, forum, jobs, AI Agent and Explore PL Network pages and a member, team and project detail page
- **THEN** each page answers with a non-5xx status and shows data loaded from the API
- **AND** the server log has no new runtime errors compared with the old runtime

#### Scenario: Image optimisation and generated assets still work

- **GIVEN** the app runs on the new runtime
- **WHEN** a client requests an optimised image through the Next.js image endpoint, an Open Graph image, `sitemap.xml`, `robots.txt` and `llms.txt`
- **THEN** each answers 200 with the expected content type

#### Scenario: Signed-in flows still work

- **GIVEN** a member signs in on a deployment that runs the new runtime
- **WHEN** they open their settings, notifications and the AI Apps (PL Infra) dashboard
- **THEN** the pages load their data with no errors compared with the old runtime

### Requirement: Image optimizer fetches only from listed hosts

The Next.js image endpoint SHALL fetch and optimise remote images only from an explicit list of https hosts (LAB-2978). It SHALL refuse a URL whose host is not on the list, and the list SHALL contain no wildcard host. A new image host is added to the list by a code change.

#### Scenario: Image from a listed host

- **GIVEN** an image URL on a listed host, for example `pl-directory-images-prod.s3.us-west-1.amazonaws.com`
- **WHEN** a page renders it through the Next.js image endpoint
- **THEN** the image renders as before

#### Scenario: Image from a host that is not listed

- **GIVEN** an image URL on a host that is not on the list
- **WHEN** a client requests it through the Next.js image endpoint
- **THEN** the endpoint refuses the request and does not fetch the URL

### Requirement: Server reads of the directory API identify the frontend

Every read (`GET`, `HEAD`) the frontend server makes to the origin of `DIRECTORY_API_URL` SHALL carry the header `x-frontend-render-token` with the value of `FRONTEND_RENDER_THROTTLE_TOKEN`, so the API's rate limit lets the reads that render pages through (LAB-3086). The header SHALL NOT be sent on writes, to any other origin, or from the browser. With no token configured, no header SHALL be sent.

#### Scenario: Crawler burst on profiles

- **GIVEN** `FRONTEND_RENDER_THROTTLE_TOKEN` is set on the frontend and the API
- **WHEN** a crawler requests many team profiles at once
- **THEN** every API read made to render them carries the token
- **AND** the API answers none of them 429

#### Scenario: Request to another host

- **WHEN** the frontend server fetches a URL outside the API's origin
- **THEN** the request does not carry the token

#### Scenario: Browser bundle

- **WHEN** a page is loaded in the browser
- **THEN** neither the HTML nor the JavaScript contains the token

### Requirement: Every response carries the security headers

Every response SHALL carry `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy: frame-ancestors 'self'` and `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`, and no `X-Powered-By`. One page is the exception (LAB-3352): `/events/embed`, which other sites frame, SHALL carry `Content-Security-Policy: frame-ancestors 'self' https:` (any https site, not plain http) and no `X-Frame-Options` (it can't allow other sites); a path that only starts like it (`/events/embedded`) keeps the rule. The pages SHALL have one viewport tag, `width=device-width, initial-scale=1`, with no zoom limit (LAB-3094).

#### Scenario: Home page response

- **WHEN** a client requests `/`
- **THEN** the response has the five headers and no `X-Powered-By`
- **AND** the HTML has one viewport tag, without `maximum-scale` or `user-scalable`

#### Scenario: Another site frames a page

- **WHEN** a page on another origin puts a directory page in an iframe
- **THEN** the browser refuses to show it

#### Scenario: Another site frames the events embed

- **WHEN** a page on `https://www.plrd.org`, or any other https site, puts `/events/embed` in an iframe
- **THEN** the browser shows it
- **WHEN** a page on a plain-http site does the same
- **THEN** the browser refuses to show it

### Requirement: Small photos load a resized copy

A photo or logo drawn in a small box SHALL load a copy from the Next.js image endpoint instead of the full-size file (LAB-3835). This applies to the team page (members, viewers, followers, projects, edit access requests), the photo at the top of a member page, suggested members and teams, the collection cards on the lists, Home's team and author logos, and the events pages. The copy SHALL be the one that the 72px list cards ask for on a 2x screen (256 pixels wide, quality 75), so the pages share it. A new width or quality is a new cost and needs a decision. `SmallPhoto` does this.

A picture on a host that is not listed, an SVG, a generated avatar and the app's own icons SHALL keep their address. The original file SHALL stay for a picture shown large, a download, an Open Graph image and structured data.

#### Scenario: A small photo on any screen

- **GIVEN** a member photo drawn at 40px
- **WHEN** a visitor opens the page on a 1x, 2x or 3x screen
- **THEN** the browser loads the 256px copy, and the photo is as sharp as before

#### Scenario: A very wide logo

- **GIVEN** a logo four times as wide as it is high, drawn in a 32px box that crops it, on a 3x screen
- **WHEN** the copy has fewer rows than the box needs
- **THEN** the page loads the original file

#### Scenario: A picture whose box is narrower on a phone

- **GIVEN** an event picture drawn at 112px on wide screens and at 64px on phones
- **WHEN** a visitor opens the list on a phone with a 3x screen
- **THEN** the page checks the copy against the 64px box, and the picture is requested once

#### Scenario: The copy cannot be made

- **GIVEN** a team logo that is an SVG file with a `.png` name, which the image endpoint refuses
- **WHEN** a page draws it small
- **THEN** the page loads the original file, and the logo shows as before
- **AND** only when the original fails too does the place show its own fallback, if it has one

#### Scenario: A new photo

- **GIVEN** a member who saves a new photo
- **WHEN** the page draws it
- **THEN** the new photo shows at once, because each upload has its own address

### Requirement: Images load in step with what the visitor sees

On `/`, images below the fold SHALL load lazily and every image SHALL declare its width and height. The logos of Home's portfolio map SHALL load when the visitor comes within about 1,200px of them (LAB-3835), and the rest of the map's logos 1.5 s after the first; the hexes are there from the start. On the Members, Teams and Projects lists, only the pictures of the first 8 cards SHALL be preloaded; the others SHALL load lazily. The image that is the largest element of a member profile SHALL be discoverable from the HTML, not only from a stylesheet.

#### Scenario: Home below the fold

- **GIVEN** a signed-out visitor on `/`
- **WHEN** the page loads
- **THEN** no image below the fold is requested before the visitor scrolls toward it
- **AND** nothing on the page shifts as images arrive

#### Scenario: The portfolio map on Home

- **GIVEN** a visitor at the top of `/`, with the map further than about 1,200px below the screen
- **WHEN** the page has loaded
- **THEN** no logo of the map was requested
- **AND** the logos near the screen load when the visitor scrolls toward the map, then the others, and they stay

#### Scenario: A list of cards

- **GIVEN** a visitor opening `/members`, `/teams` or `/projects`
- **WHEN** the browser reads the page's HTML
- **THEN** it preloads the pictures of the first 8 cards only
- **AND** the picture of a later card is requested as the visitor scrolls toward it

#### Scenario: Member profile hero

- **GIVEN** a signed-out visitor opening a member profile
- **WHEN** the browser reads the page's HTML
- **THEN** the request for the largest element's image starts without waiting for a stylesheet

### Requirement: A new page opens at the top

When an in-app link or push opens a different page (a new pathname, or a new `view` on the same path, such as `/?view=news`), the page SHALL open scrolled to the top, whatever the previous page's offset (LAB-3169). A change of other query parameters on the same page (filters, `?news=` story modals) SHALL keep the scroll position. Back and Forward, the first page load, and URLs with a `#hash` SHALL be left to the browser and Next.

#### Scenario: Focus-area link from the bottom of Home

- **GIVEN** a visitor scrolled down to "Browse by focus area" on `/`
- **WHEN** they open Teams or Projects on a card
- **THEN** the list page opens at its top

#### Scenario: Filter on a list

- **GIVEN** a visitor scrolled down `/teams`
- **WHEN** they tick a filter
- **THEN** the page stays where it was

### Requirement: Code that cannot show is not loaded

`/` SHALL NOT load the Husky chat or its syntax highlighter unless the URL is a shared answer (`?showmodal=husky&discoverid=<slug>`) (LAB-3589). For a shared answer, the Husky code SHALL load together with the answer fetch, and the dialog SHALL open once both are in, as before. The LabOS agent panel (with Markdown and the code highlighter) SHALL load for a signed-in member with the local agent gate on, requested together with the agent's own code and before the access check answers, so neither Ctrl/⌘ J nor `?agent=profile` waits for it. Signed-out visitors and members with the gate off SHALL NOT load it. The resize handle stays in the main bundle (`GlobalFeedback` uses it). If the panel fails to load, the next open SHALL try once more, and if that fails too the agent SHALL close so the corner shows again. None of this SHALL change what any visitor sees.

#### Scenario: Signed-out Home

- **GIVEN** a signed-out visitor on `/`
- **WHEN** the page has loaded
- **THEN** no Husky chat, syntax-highlighter or agent panel chunk was fetched

#### Scenario: Shared Husky answer

- **GIVEN** a visitor opening `/?showmodal=husky&discoverid=<slug>` for a live answer
- **WHEN** the answer and the Husky code have both arrived
- **THEN** the shared-answer dialog opens, with the page loader shown until then
- **AND** a failed code load shows the same retryable message as a failed fetch

#### Scenario: Member with agent access

- **GIVEN** a signed-in member whose access check returns `{ "enabled": true }`
- **WHEN** they press Ctrl/⌘ J after the page has loaded, or open `/members/<their uid>?agent=profile`
- **THEN** the panel shows as soon as access is confirmed, as the code was fetched alongside the access check

#### Scenario: Panel code fails to load

- **GIVEN** a member with agent access whose panel fetch failed
- **WHEN** they open the agent
- **THEN** the panel code is fetched again and the panel shows
- **AND** if that fetch fails too, the agent closes and the corner shows again

### Requirement: Dialogs load their code when they are needed

A page SHALL NOT load the code of the sign-up wizard, the support form, the search loader's animation or the AI Search dialog before the visitor needs it (LAB-3835). The support form SHALL start to load when the pointer, the focus or a touch reaches a button that opens it, and that button SHALL be marked busy (`aria-busy`) while a press waits for the form; the loader's animation SHALL start to load when the search field gets the focus. The feedback drawer, the office-hours rating dialog and the notifications connection SHALL load only for signed-in members. The first press SHALL open the dialog however slow the network is, with no second press, and links that open a dialog by URL (`?dialog=signup`, `?dialog=contactSupport`, `#login`) SHALL work as before. A failed load SHALL be tried up to three times and SHALL NOT break the page. After the third failure the support form, the sign-up wizard and the register dialog SHALL close, and a toast SHALL say that it did not load and to refresh the page; the next press SHALL start again. A failed early load, and a failed load of a part that shows by itself, SHALL stay silent.

#### Scenario: Help on a slow network

- **GIVEN** a visitor on a slow network whose page has loaded
- **WHEN** they press the help button once
- **THEN** the support form opens when its code arrives, on the topic they chose

#### Scenario: Tab left open over a release

- **GIVEN** a tab whose page asks for a file that the new release does not have
- **WHEN** the visitor presses the help button and three tries fail
- **THEN** a toast says "This did not load. Refresh the page to try again."
- **AND** the page keeps working

#### Scenario: Link to the sign-up wizard

- **WHEN** a signed-out visitor opens `/members?dialog=signup`
- **THEN** the sign-up wizard opens

#### Scenario: Signed-out visitor

- **WHEN** a signed-out visitor loads a page and presses nothing
- **THEN** no code for the sign-up wizard, the support form, the feedback drawer or the notifications connection was fetched

### Requirement: Fonts below the first screen are not preloaded

A font used only below the first screen SHALL NOT be preloaded. Next preloads a font on every page whose packed CSS holds its rule, also when that page shows no text in it.

#### Scenario: Members page

- **WHEN** a visitor opens `/members`
- **THEN** Inter is the only preloaded font

### Requirement: Home sends the map only what it draws

On `/` (signed in and out) the server SHALL turn the merged portfolio into map tiles before sending it (LAB-3591): each tile carries its profile link (`href`) and only the fields the map, its card and the list read. `uid`, `projectUid`, `source` and the Directory logo (`directoryLogo`) SHALL stay on the server, and the focus-area logo piles SHALL be built there. `/explore-pl-network` SHALL send the same tiles plus `uid`, which its analytics send. Tiles, links, piles and their order SHALL stay as before.

#### Scenario: Signed-out Home's map

- **GIVEN** a signed-out visitor on `/`
- **WHEN** the page loads
- **THEN** the page data holds one tile per portfolio row, in the fallback file's order, each with its `href`
- **AND** it holds no row's `uid`, `source` or `directoryLogo`, and four logo piles of at most four logos

#### Scenario: A tile's profile link

- **GIVEN** a portfolio team the Directory API returned
- **WHEN** a visitor opens its tile and presses "View profile on PL Network", or its row in the List view
- **THEN** it opens `/teams/<uid>`, as before; a project entry opens `/projects/<uid>` and an unmatched team a directory search by name

### Requirement: Home sends stories only what the list and the story read

The signed-out Home SHALL send its This week stories, and a deep-linked `?news=` story, with only the fields the list, the story modal and their analytics read, `contentHtml` and the image variants included (LAB-3591). Fields read only on the server (`editorialRank`, for the pick order) or by no one (`focusAreas`, `subFocusAreas`, `createdAt`, `discussion`, `isFollowed`, `sources`) SHALL stay there. The number, order and content of the stories SHALL stay as before.

#### Scenario: Opening a story

- **GIVEN** a signed-out visitor on `/`
- **WHEN** they open a This week story
- **THEN** the modal shows the same body, image, sources, tags and counts as before
