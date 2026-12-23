import { CalendarUpdateEmailsStop } from '@/components/page/email-preferences/components/CalendarUpdateEmailsStop';

export const dynamic = 'force-dynamic';

/**
 * "Unsubscribe" in the daily calendar update email lands here (LAB-3751). Public on purpose, like
 * `/settings/email/stop`: `/settings/*` is not gated by proxy.ts, and this page does not redirect signed-out visitors.
 */
export default function CalendarUpdateEmailsStopPage() {
  return <CalendarUpdateEmailsStop />;
}
