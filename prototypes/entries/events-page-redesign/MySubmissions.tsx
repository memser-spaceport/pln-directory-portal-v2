'use client';

/**
 * My Submissions (2026-12-08, "we should have 'My submission' page"): production's `/events/mine`
 * (components/page/events/my-submissions), transcribed onto mock data.
 *
 * Imported as is: MySubmissionsToolbar (search + Upcoming | Past), DeleteEventDialog, BackButton, and
 * every stylesheet (page, list, row). Copied and simplified: MySubmissionsPage, MySubmissionsList and
 * MySubmissionRow, which read react-query (useMyEvents / useDeleteEvent) and services constants. Their
 * markup and classes are production's; only the data and the delete are local. Dates are the strings
 * production's formatEventDateLine renders ("15th Dec 2026, 18:00 - … (UTC -05:00)").
 *
 * Deviation: Modify / View go to production's form route (/events/submit); the edit form is not
 * prototyped here. Opened from the Submissions menu (2026-12-29).
 */

import clsx from 'clsx';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import { Badge, type BadgeProps } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import btn from '@/components/common/Button/Button.module.scss';
import { BackButton } from '@/components/ui/BackButton';
import { DeleteEventDialog } from '@/components/page/events/my-submissions/DeleteEventDialog';
import { MySubmissionsToolbar } from '@/components/page/events/my-submissions/MySubmissionsToolbar';
import page from '@/components/page/events/my-submissions/MySubmissionsPage.module.scss';
import list from '@/components/page/events/my-submissions/MySubmissionsList.module.scss';
import row from '@/components/page/events/my-submissions/MySubmissionRow.module.scss';
import type { EventStatus } from '@/services/events/event-submission.types';

type Period = 'upcoming' | 'past';

interface Submission {
  uid: string;
  name: string;
  /** ISO start, for the period, the month and the sort. */
  start: string;
  end: string;
  status: EventStatus;
  /** Production's date line, as formatEventDateLine writes it. */
  dates: string;
  /** "Last Modified", as production's lastModified writes it (en-GB, 24h). */
  modified: string;
}

// services/events/event-form EVENT_STATUS_LABEL, verbatim.
const STATUS_LABEL: Record<EventStatus, string> = {
  DRAFT: 'Draft',
  PENDING: 'Submitted',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

const STATUS_VARIANT: Record<EventStatus, BadgeProps['variant']> = {
  DRAFT: 'brand',
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'error',
};

/* One of each status upcoming, plus two past, so every row state shows. */
const SUBMISSIONS: Submission[] = [
  {
    uid: 'sub-founders-demo',
    name: 'Founders Demo Night',
    start: '2026-12-15T18:00:00-05:00',
    end: '2026-12-15T21:00:00-05:00',
    status: 'APPROVED',
    dates: '15th Dec 2026, 18:00 - 15th Dec 2026, 21:00 (UTC -05:00)',
    modified: '01/12/2026, 10:42',
  },
  {
    uid: 'sub-neuro-salon',
    name: 'Neurotech Salon: Closed-Loop Interfaces',
    start: '2027-01-21T17:30:00-08:00',
    end: '2027-01-21T20:00:00-08:00',
    status: 'PENDING',
    dates: '21st Jan 2027, 17:30 - 21st Jan 2027, 20:00 (UTC -08:00)',
    modified: '06/12/2026, 16:08',
  },
  {
    uid: 'sub-dhr-workshop',
    name: 'Digital Human Rights Workshop',
    start: '2027-01-28T10:00:00+01:00',
    end: '2027-01-28T16:00:00+01:00',
    status: 'REJECTED',
    dates: '28th Jan 2027, 10:00 - 28th Jan 2027, 16:00 (UTC +01:00)',
    modified: '04/12/2026, 09:15',
  },
  {
    uid: 'sub-funding-breakfast',
    name: 'Public Goods Funding Breakfast',
    start: '2027-02-17T08:30:00-08:00',
    end: '2027-02-17T10:00:00-08:00',
    status: 'DRAFT',
    dates: '17th Feb 2027, 08:30 - 17th Feb 2027, 10:00 (UTC -08:00)',
    modified: '07/12/2026, 21:37',
  },
  {
    uid: 'sub-libp2p-day',
    name: 'libp2p Day',
    start: '2026-12-03T10:00:00+00:00',
    end: '2026-12-03T17:00:00+00:00',
    status: 'APPROVED',
    dates: '3rd Dec 2026, 10:00 - 3rd Dec 2026, 17:00 (UTC +00:00)',
    modified: '12/11/2026, 14:20',
  },
  {
    uid: 'sub-berlin-meetup',
    name: 'PL Berlin Builders Meetup',
    start: '2026-10-22T19:00:00+02:00',
    end: '2026-10-22T22:00:00+02:00',
    status: 'APPROVED',
    dates: '22nd Oct 2026, 19:00 - 22nd Oct 2026, 22:00 (UTC +02:00)',
    modified: '30/09/2026, 11:02',
  },
];

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** mySubmissions.ts groupByMonth: earliest month first, earliest start first inside it. */
function groupByMonth(events: Submission[]) {
  const months = new Map<string, Submission[]>();
  [...events]
    .sort((a, b) => a.start.localeCompare(b.start))
    .forEach((e) => {
      const key = e.start.slice(0, 7);
      months.set(key, [...(months.get(key) ?? []), e]);
    });
  return [...months.entries()].map(([key, monthEvents]) => {
    const [y, m] = key.split('-');
    return { key, label: `${MONTHS[Number(m) - 1]} ${y}`, events: monthEvents };
  });
}

export function MySubmissions({ backHref, submitHref }: { backHref: string; submitHref: string }) {
  const [events, setEvents] = useState(SUBMISSIONS);
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState('');
  const [period, setPeriod] = useState<Period>('upcoming');
  const [toDelete, setToDelete] = useState<Submission | null>(null);

  const months = useMemo(() => {
    const now = Date.now();
    const text = query.trim().toLowerCase();
    return groupByMonth(
      events.filter(
        (e) => new Date(e.end).getTime() >= now === (period === 'upcoming') && (!text || e.name.toLowerCase().includes(text)),
      ),
    );
  }, [events, period, query]);

  const clearSearch = () => {
    setSearchText('');
    setQuery('');
  };

  return (
    <div className={page.page}>
      <div className={page.container}>
        <BackButton to={backHref} forceTo className={page.back} />
        <header className={page.header}>
          <h1 className={page.title}>My submissions</h1>
          <a
            href={submitHref}
            target="_blank"
            rel="noreferrer"
            className={clsx(btn.root, btn.small, btn.fill, btn.primary, page.submit)}
          >
            Submit an event
          </a>
        </header>

        <MySubmissionsToolbar
          searchText={searchText}
          period={period}
          onSearchTextChange={setSearchText}
          onSearch={() => setQuery(searchText)}
          onClear={clearSearch}
          onPeriodChange={(next) => {
            if (next === period) return;
            setPeriod(next);
            clearSearch();
          }}
        />
        <div className={list.body}>
          {months.length === 0 ? (
            <div className={list.state}>
              <p className={list.stateText}>No Events currently available</p>
            </div>
          ) : (
            months.map((month) => (
              <section key={month.key} className={list.month} aria-label={month.label}>
                <h2 className={list.monthTitle}>{month.label}</h2>
                <ul className={list.rows}>
                  {month.events.map((event) => (
                    <SubmissionRow key={event.uid} event={event} onDelete={setToDelete} />
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>

        <DeleteEventDialog
          isOpen={!!toDelete}
          deleting={false}
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            setEvents((all) => all.filter((e) => e.uid !== toDelete?.uid));
            setToDelete(null);
          }}
        />
      </div>
    </div>
  );
}

/** MySubmissionRow, verbatim but for the data: a member (not an admin) can't delete an approved event. */
function SubmissionRow({ event, onDelete }: { event: Submission; onDelete: (e: Submission) => void }) {
  const canDelete = event.status !== 'APPROVED';
  const openLabel = event.status === 'REJECTED' ? 'View' : 'Modify';
  return (
    <li className={row.row}>
      <div className={row.main}>
        <h3 className={row.name}>{event.name}</h3>
        <p className={row.dates}>{event.dates}</p>
        <Badge variant={STATUS_VARIANT[event.status]} className={row.status}>
          {STATUS_LABEL[event.status]}
        </Badge>
      </div>
      <div className={row.side}>
        <div className={row.actions}>
          {canDelete && (
            <Button style="link" variant="error" size="s" aria-label={`Delete ${event.name}`} onClick={() => onDelete(event)}>
              Delete
            </Button>
          )}
          <Link
            href="/events/submit"
            className={clsx(btn.root, btn.small, btn.link, btn.primary)}
            aria-label={`${openLabel} ${event.name}`}
          >
            {openLabel}
          </Link>
        </div>
        <p className={row.modified}>Last Modified: {event.modified}</p>
      </div>
    </li>
  );
}
