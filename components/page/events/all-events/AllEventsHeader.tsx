import Link from 'next/link';

import { ArrowBackIcon } from '@/components/icons';

import s from './AllEventsPage.module.scss';

/**
 * The title, one line about the page and, for a signed-in member with events submitted in LabOS, "My Submissions" on
 * the description's line, with an arrow (the prototype of 2026-12-08). "Submit an event" is in the sticky bars
 * (LAB-3576), not here. The page has no link to the PL events app (LAB-3420): the event data will move here soon.
 */
export function AllEventsHeader({ mySubmissionsHref }: { mySubmissionsHref?: string }) {
  return (
    <header className={s.header}>
      <div className={s.headerText}>
        <h1 className={s.title}>Events</h1>
        <p className={s.lede}>Meetups and conferences across the Protocol Labs network.</p>
      </div>
      {mySubmissionsHref && (
        <div className={s.headerActions}>
          <Link href={mySubmissionsHref} className={s.textLink}>
            My Submissions
            <ArrowBackIcon aria-hidden className={s.textLinkIcon} />
          </Link>
        </div>
      )}
    </header>
  );
}
