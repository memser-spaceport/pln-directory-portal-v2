import type { Metadata } from 'next';

import { CalendarUpdateEmailsStop } from '@/components/page/email-preferences/components/CalendarUpdateEmailsStop';
import { calendarEmailsLink } from '@/services/members/calendar-update-emails.service';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Event emails | Protocol Labs Directory',
  robots: { index: false, follow: false },
  // The address carries the member's link token: never send it on as a Referer.
  referrer: 'no-referrer',
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * "Unsubscribe from <calendar>" and the footer's Unsubscribe in a calendar update email land here (LAB-3751). Public
 * on purpose, like `/settings/email/stop`: `/settings/*` is not gated by proxy.ts. The read changes nothing; the page
 * stops or resumes only on a press.
 */
export default async function CalendarUpdateEmailsStopPage({ searchParams }: Props) {
  const raw = (await searchParams).token;
  const token = typeof raw === 'string' && raw ? raw : null;
  const initial = token ? await calendarEmailsLink('read', token) : ({ ok: false, reason: 'invalid' } as const);
  return <CalendarUpdateEmailsStop token={token} initial={initial} />;
}
