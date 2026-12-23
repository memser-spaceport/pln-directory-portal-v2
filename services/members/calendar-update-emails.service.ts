import { ActivationEmailsAction, changeEmailsByToken } from '@/services/members/activation-emails.service';

/**
 * The link in the daily calendar update email (LAB-3751): `POST /v1/calendar-update-emails/stop` and `/resume`, public,
 * with the link's token as the credential, the same way as the activation emails' stop link.
 */
export const changeCalendarUpdateEmails = (action: ActivationEmailsAction, token: string) =>
  changeEmailsByToken('calendar-update-emails', action, token);
