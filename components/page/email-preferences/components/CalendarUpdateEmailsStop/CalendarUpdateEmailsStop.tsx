'use client';

import {
  EmailsStopConfig,
  EmailsStopLanding,
} from '@/components/page/email-preferences/components/ActivationEmailsStop/ActivationEmailsStop';
import { changeCalendarUpdateEmails } from '@/services/members/calendar-update-emails.service';

const CALENDAR_UPDATE_EMAILS: EmailsStopConfig = {
  change: changeCalendarUpdateEmails,
  name: 'calendar update emails',
  stillComes: 'Your calendars and the other emails you chose stay as they are.',
};

/**
 * Landing page for "Unsubscribe" in the daily calendar update email (`/settings/email/calendar-updates/stop?token=…`,
 * LAB-3751): the activation emails' stop page with its own route and words. Works signed out; loading it stops the
 * emails, then it offers an undo.
 */
export function CalendarUpdateEmailsStop() {
  return <EmailsStopLanding config={CALENDAR_UPDATE_EMAILS} />;
}
