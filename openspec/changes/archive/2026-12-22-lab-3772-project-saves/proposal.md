# Proposal

## Why

[LAB-3772](https://linear.app/protocollabs/issue/LAB-3772): after a project save, the project page and the edit form can show the old values. A description or README save sent back the whole project as the page had loaded it, so it could undo a newer save.

[LAB-3773](https://linear.app/protocollabs/issue/LAB-3773): a project whose KPIs are null in the API showed the error message in place of its page.

## What Changes

- Every project save expires the cached project, so the next load waits for the new values.
- A description or README save reads the latest project first and changes only that field.
- A null or missing list of a project is read as an empty list. No backend change.

## Capabilities

### Modified Capabilities

- `projects`: project saves, and a project with a null list.

## Impact

- `services/projects.service.ts`, `app/actions/projects.actions.ts`, and the description and README sections in `components/page/project-details/`.
