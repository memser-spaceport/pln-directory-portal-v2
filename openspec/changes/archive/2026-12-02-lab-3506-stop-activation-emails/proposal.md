## Why

LAB-3506 (Goal LAB-3399): every activation email (F1, J3) ends with "Stop these emails". One click stops all activation emails, with no sign-in and no "Are you sure?" step, and opens a confirmation page with an undo. Decided Dec 2, 2026: the page stops the emails when it loads (its script calls the API), so mail scanners that only fetch the link change nothing. Backend: `pln-directory-portal` change `lab-3506-activation-email-rules` (`POST v1/activation-emails/stop` / `resume`, `GET/PUT v1/notification/settings/:uid/activation-emails`).

## What Changes

- New public page `/settings/email/stop?token=…`: on load it stops activation emails and shows the confirmation from Figma ("Stop these emails · Confirmation page"): "Email preferences" label, "You won't get these emails anymore", "We stopped suggested-action emails to {email}. The weekly digest and other emails you chose still come as usual.", button "Turn them back on", link "Manage all email preferences" → `/settings/email`.
- "Turn them back on" restores them on the same page and says so.
- `/settings/email` gets a switch for these emails, so a signed-in member can see and change it.

## Out of scope

The emails themselves (F1 LAB-3504, J3 LAB-3505), the send rules (backend), any change to the digest or other email settings.

## Capabilities

### New Capabilities

- `settings`: email settings pages (this change adds the activation-email stop page and switch). Reused name for future email-preference specs.

## Impact

- `app/settings/email/stop/page.tsx` (new), `components/page/email-preferences/components/ActivationEmailsStop/` (new), `ActivationEmails` switch next to `SuggestedCandidatesEmail` in `EmailPreferencesForm`.
- `services/` public stop/resume calls (plain `fetch`, not `customFetch`), and signed-in get/update hooks.
