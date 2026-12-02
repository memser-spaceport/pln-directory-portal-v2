## 1. Stop page

- [ ] 1.1 Public stop/resume service calls (`invalid` for 401/400, `failed` otherwise) returning the email
- [ ] 1.2 `/settings/email/stop` page: stop on load once per token; Figma layout desktop and mobile; all states
- [ ] 1.3 "Turn them back on" and the second undo

## 2. Settings switch

- [ ] 2.1 Get/update hooks for `v1/notification/settings/:uid/activation-emails`
- [ ] 2.2 "Suggested-action emails" switch in Email Preferences for every signed-in member

## 3. Tests

- [ ] 3.1 Page: one POST per token, success copy with the email, resume, invalid/failed states, no token
- [ ] 3.2 Switch: reads, disabled until loaded, writes
