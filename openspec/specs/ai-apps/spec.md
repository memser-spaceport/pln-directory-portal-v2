# ai-apps Specification

## Purpose

What a member sees on the LabOS AI Apps pages (`/pl-infra/ai-apps`): the app page and the states it shows for an app that is running, not deployed yet, private, missing, or deleted.

## Requirements

### Requirement: "App not found" only for a missing or deleted app

The app page SHALL show "App not found." only when the app does not exist or is deleted. An app that exists and that the viewer may see MUST NOT show "App not found." because it has no address yet.

#### Scenario: Unknown app

- **GIVEN** a signed-in member with AI Apps access
- **WHEN** they open the app page for an id that does not exist
- **THEN** the page shows "App not found."

#### Scenario: Deleted app

- **GIVEN** an app that was deleted
- **WHEN** a member opens its app page
- **THEN** the page shows "App not found."

#### Scenario: Existing app with no address

- **GIVEN** an app that exists, is not deleted, and has never been deployed to any environment
- **WHEN** a member who may view it opens its app page
- **THEN** the page does not show "App not found."

### Requirement: A never-deployed draft opens its setup view

When Production is a draft that has never been deployed, the app page SHALL show the setup view instead of the running app. The setup view shows the app name, its status for each environment, and the Private badge when the app is private.

#### Scenario: Owner opens a private draft

- **GIVEN** a private app whose Production is a never-deployed draft that needs required values
- **WHEN** the app's owner opens its app page
- **THEN** the page shows the setup view with the form for the required values and the deploy action

#### Scenario: Directory admin opens the same draft

- **GIVEN** the same never-deployed draft
- **WHEN** a directory admin opens its app page
- **THEN** the page shows the same setup view with the form and the deploy action

#### Scenario: Another member opens an open draft

- **GIVEN** an open app whose Production is a never-deployed draft
- **WHEN** a member who is not its owner or a directory admin opens its app page
- **THEN** the page shows that the app is not deployed yet and that only its owner can provide the values and deploy it
- **AND** the page shows no form and no deploy action

#### Scenario: Draft with both environments undeployed

- **GIVEN** an app whose Production and Preview are both never-deployed drafts
- **WHEN** the owner opens its app page
- **THEN** the page shows the setup view with both statuses, "Prod Draft" and "Preview Draft"

### Requirement: Production without a deployment shows a "not deployed" state

When Production is selected, has nothing deployed, and is not a draft waiting for setup, the app page SHALL show a "Production is not deployed yet" state in place of the running app. The page header stays, including the environment switch for viewers who may open Preview.

#### Scenario: Production never deployed, Preview not available to the viewer

- **GIVEN** an app whose Production has never been deployed and has no draft to set up
- **AND** a viewer who may not open its Preview
- **WHEN** the viewer opens the app page
- **THEN** the page shows "Production is not deployed yet"

#### Scenario: Viewer switches from Preview back to Production

- **GIVEN** an app whose Production has never been deployed and whose Preview is deployed
- **AND** a viewer who may open its Preview
- **WHEN** the viewer selects Production in the environment switch
- **THEN** the page shows "Production is not deployed yet" and the switch still offers Preview

### Requirement: The page opens on Preview when only Preview has an address

When Production has nothing deployed and no draft to set up, and the viewer may open a Preview that has an address, the app page SHALL open on Preview. The viewer's own choice in the environment switch MUST win after that.

#### Scenario: Preview-only app

- **GIVEN** an app whose Production has never been deployed and whose Preview has an address
- **AND** a viewer who may open its Preview
- **WHEN** the viewer opens the app page
- **THEN** Preview is selected

#### Scenario: Production is deployed

- **GIVEN** an app whose Production and Preview both have an address
- **WHEN** a viewer who may open its Preview opens the app page
- **THEN** Production is selected

### Requirement: The app feedback drawer uses the shared switch

The app feedback drawer SHALL use `PillSwitch` for Feedback and Comments. The Comments tab SHALL keep its count when the count is greater than zero.

### Requirement: The manage menu follows canManage and canDelete

The AI Apps grid and the app page SHALL show the manage menu when the app payload has `canManage` true, including when the viewer is an app admin. The menu SHALL hide Delete app when `canDelete` is false. Deployment settings SHALL hide Tear down when `canDelete` is false. When `canDelete` is absent, Delete app and Tear down SHALL stay available.

#### Scenario: An app admin opens the menu

- **GIVEN** an app whose payload has `canManage` true and `canDelete` false
- **WHEN** the viewer opens the manage menu
- **THEN** Manage access is available
- **AND** Delete app is not shown

### Requirement: Deployment logs use the shared environment switch

The logs modal SHALL use `PillSwitch` for Production and Preview. Preview SHALL remain hidden when the existing app payload does not allow it.

### Requirement: Manage access edits the production audience

The Deployment settings and Manage access environment rows SHALL use the shared `PillSwitch`. They SHALL keep their existing disabled states and environment callbacks.

On the Production tab, Manage access SHALL show policies, permissions, and named members, with its own Save. That Save SHALL send only those three lists. Preview SHALL NOT show that section. The Owners section and the App admins section SHALL show only when `canDelete` is true. App admin search SHALL use the same member search as the private list.

### Requirement: The UI shows every owner of an app

The AI Apps card SHALL show every owner. One owner SHALL keep the current "by" line. Two owners SHALL read "by" and both names, joined with "and". Three or more owners SHALL read "by" the first name and a "+N" count. Each visible name SHALL link to that member's profile. Multiple owners SHALL use overlapping pictures. The private list in Manage access SHALL tag every owner as Owner. The Owners section SHALL hide the remove control when only one owner remains. An owner who removes themselves SHALL confirm, then the modal SHALL close. Search, the creator filter, and the latest-own-app helper SHALL match any owner. When the API omits `owners`, the UI SHALL treat `member` as the only owner. The app page SHALL name every owner in the messages that say who can retry or deploy.

#### Scenario: A card with two owners

- **GIVEN** an app whose payload lists two owners
- **WHEN** a member views the AI Apps grid
- **THEN** the card shows both names joined with "and"

#### Scenario: An older API omits owners

- **WHEN** the app payload has `member` and no `owners`
- **THEN** the card shows that one member as the owner

#### Scenario: Production audience save

- **WHEN** a manager saves the audience section
- **THEN** the request body has policy codes, permission codes, and member uids
- **AND** the private-list save is a separate request

### Requirement: Shared view switches on the app page and feedback form

The app page SHALL use `PillSwitch` for Production and Preview (LAB-3481). The feedback form SHALL use `PillSwitch` for Rich and Markdown. Each switch SHALL use the shared slide and move at once with reduced motion. The switch SHALL NOT change access to Preview or the feedback draft.
