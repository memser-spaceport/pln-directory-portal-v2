'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/page/email-preferences/components/ActivationEmailsStop/ActivationEmailsStop';
import s from '@/components/page/email-preferences/components/ActivationEmailsStop/ActivationEmailsStop.module.scss';
import {
  calendarEmailsLink,
  CalendarEmailsLink,
  CalendarEmailsLinkAction,
  CalendarEmailsLinkResult,
} from '@/services/members/calendar-update-emails.service';

/** Where "Change how often" goes: the Event Calendars card of the email settings. */
export const EVENT_CALENDARS_SETTINGS_HREF = '/settings/email#event-calendars';

type Change = 'stop' | 'resume';

/** Whether the link's emails come now: that calendar's (scope `calendar`) or all of them (scope `all`). */
const emailsOn = (link: CalendarEmailsLink) =>
  link.scope === 'calendar' ? link.frequency !== 'OFF' : link.calendarUpdateEmailsEnabled;

/** What the page says, before any press (`done` null) and after one. */
function words(link: CalendarEmailsLink, done: Change | null): { title: string; text: string; button: string } {
  const to = link.email ? ` to ${link.email}` : '';
  if (link.scope === 'calendar') {
    const name = link.calendarName ?? 'this calendar';
    const from = link.calendarName ? `the ${link.calendarName} calendar` : 'this calendar';
    if (done === 'stop')
      return {
        title: `You won’t get emails from ${name} anymore`,
        text: `We turned off emails from ${from}${to}. You’re still subscribed: it stays in Your calendars and you still get its notices in the directory. Your other calendars email you as before.`,
        button: 'Turn them back on',
      };
    if (done === 'resume')
      return {
        title: `Emails from ${name} are back on`,
        text: `We’ll email ${link.email || 'you'} about new events and changes in ${from} again.`,
        button: 'Stop these emails',
      };
    return emailsOn(link)
      ? {
          title: `Stop emails from ${name}?`,
          text: 'You’ll still be subscribed: it stays in Your calendars and you still get its notices in the directory.',
          button: `Unsubscribe from ${name}`,
        }
      : {
          title: `You don’t get emails from ${name}`,
          text: 'You’re still subscribed: it stays in Your calendars and you still get its notices in the directory.',
          button: 'Turn them back on',
        };
  }
  if (done === 'stop')
    return {
      title: 'You won’t get event emails anymore',
      text: `We stopped all emails about your calendars${to}. You’re still subscribed to them, and we kept your choice for each calendar for when you turn them back on.`,
      button: 'Turn them back on',
    };
  if (done === 'resume')
    return {
      title: 'Event emails are back on',
      text: `We’ll send emails about your calendars${to} again, as you set each one.`,
      button: 'Stop these emails',
    };
  return emailsOn(link)
    ? {
        title: 'Stop all event emails?',
        text: 'You’ll stay subscribed to your calendars, and we’ll keep your choice for each one for when you turn them back on.',
        button: 'Unsubscribe from all event emails',
      }
    : {
        title: 'You don’t get event emails',
        text: 'You’re still subscribed to your calendars, and they keep their notices in the directory.',
        button: 'Turn them back on',
      };
}

/**
 * The calendar update email's unsubscribe page (`/settings/email/calendar-updates/stop?token=…`, LAB-3751): for
 * "Unsubscribe from <calendar>" (one calendar) and the footer's Unsubscribe (all event emails). The route reads the
 * link first, which changes nothing; only a press stops or resumes, because mail scanners open links (the
 * List-Unsubscribe one-click header covers mail apps). After a press it offers the undo. Works signed out.
 */
export function CalendarUpdateEmailsStop({
  token,
  initial,
}: {
  token: string | null;
  initial: CalendarEmailsLinkResult;
}) {
  const [link, setLink] = useState<CalendarEmailsLinkResult>(initial);
  const [done, setDone] = useState<Change | null>(null);
  const [busy, setBusy] = useState(false);
  // What a failed call's "Try again" repeats: the press, or the read when the page could not read the link.
  const [failed, setFailed] = useState<CalendarEmailsLinkAction>('read');

  const run = (action: CalendarEmailsLinkAction) => {
    if (!token || busy) return;
    setBusy(true);
    calendarEmailsLink(action, token).then((result) => {
      setBusy(false);
      setLink(result);
      if (result.ok) {
        // A read changes nothing, so the page asks again; a press shows what it did.
        if (action !== 'read') setDone(action);
      } else {
        setFailed(action);
      }
    });
  };

  const links = (
    <>
      <Link href={EVENT_CALENDARS_SETTINGS_HREF} className={s.link}>
        Change how often
      </Link>
      <Link href="/settings/email" className={s.link}>
        Manage all email preferences
      </Link>
    </>
  );

  if (!token || (!link.ok && link.reason === 'invalid')) {
    return (
      <Card title="This link doesn’t work anymore">
        <Link href="/settings/email" className={s.link}>
          Manage all email preferences
        </Link>
      </Card>
    );
  }

  if (!link.ok) {
    return (
      <Card title="Something went wrong">
        <Button className={s.button} disabled={busy} aria-busy={busy} onClick={() => run(failed)}>
          Try again
        </Button>
      </Card>
    );
  }

  // A calendar link while all event emails are off: this calendar sends nothing either, and its stop or resume would
  // not change that (a calendar resume leaves the member-wide switch off). Say so and point to the settings card.
  if (link.link.scope === 'calendar' && link.link.frequency !== null && !link.link.calendarUpdateEmailsEnabled) {
    const name = link.link.calendarName ?? 'this calendar';
    return (
      <Card
        title="All your event emails are off"
        text={`You turned off all emails about your calendars, so ${name} doesn’t email you either. Turn event emails back on in your email settings to get them again.`}
      >
        <Link href={EVENT_CALENDARS_SETTINGS_HREF} className={s.link}>
          Turn on event emails
        </Link>
        <Link href="/settings/email" className={s.link}>
          Manage all email preferences
        </Link>
      </Card>
    );
  }

  // A calendar link whose subscription is gone: the API answers no name and no frequency, and a press changes nothing.
  if (link.link.scope === 'calendar' && link.link.frequency === null) {
    return (
      <Card
        title="You don’t get emails from this calendar"
        text="You’re no longer subscribed to it, so it doesn’t email you."
      >
        {links}
      </Card>
    );
  }

  const { title, text, button } = words(link.link, done);
  const next: Change = emailsOn(link.link) ? 'stop' : 'resume';

  return (
    <Card title={title} text={text}>
      <Button className={s.button} disabled={busy} aria-busy={busy} onClick={() => run(next)}>
        {button}
      </Button>
      {links}
    </Card>
  );
}
