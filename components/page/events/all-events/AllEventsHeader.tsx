'use client';

import clsx from 'clsx';
import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';

import { useEventsAnalytics } from '@/analytics/events.analytics';
import { ArrowBackIcon } from '@/components/icons';
import { EVENTS_CONTRIBUTORS_PATH } from '@/components/page/events/all-events/SideCards/SideCards';
import type { ContributorsTab } from '@/services/events/contributors';
import type { ContributorCounts } from '@/services/events/contributors.types';
import { useContributorsSummary } from '@/services/events/hooks/useContributorsSummary';

import s from './AllEventsPage.module.scss';

const LEDE = 'Meetups, conferences and workshops';

/** The lede's two links, in sentence order: each opens its tab of the Event contributors page (People is its default). */
const CONTRIBUTOR_LINKS: { tab: ContributorsTab; href: string; one: string; many: string }[] = [
  { tab: 'teams', href: `${EVENTS_CONTRIBUTORS_PATH}?tab=teams`, one: 'team', many: 'teams' },
  { tab: 'people', href: EVENTS_CONTRIBUTORS_PATH, one: 'person', many: 'people' },
];

/**
 * The title, one line about the page and, on the description's line, "My Submissions" with an arrow for a signed-in
 * member with events submitted in LabOS (the prototype of 2026-12-08), then Share from 1024px (LAB-3750). "Submit an event" is in the sticky bars
 * (LAB-3576), not here. The page has no link to the PL events app (LAB-3420): the event data will move here soon.
 *
 * The description says who runs the events (LAB-3654, the prototype's lede of 2026-12-14): "run by N teams and N people"
 * with each count a link to the Event contributors page, the arrow on the last one. A count of 0 drops its part; with
 * no counts (failed, or both 0) the sentence ends after "workshops".
 *
 * The server waits at most 1 second for the counts (LAB-3654); the contributors API can take longer while the cache is
 * cold, after a deploy or an event change. Then the header reads the tiles' own query in the browser and the links come
 * in once it answers. The embed renders no header, so it asks for nothing.
 */
export function AllEventsHeader({
  mySubmissionsHref,
  contributors: fromServer = null,
  share,
}: {
  mySubmissionsHref?: string;
  contributors?: ContributorCounts | null;
  /** The Share menu for the view on show and its filters (LAB-3540); none while there are no events to share. */
  share?: ReactNode;
}) {
  const analytics = useEventsAnalytics();
  const { data: summary } = useContributorsSummary({ enabled: !fromServer });
  const teams = summary?.teams?.total;
  const people = summary?.people?.total;
  const contributors: ContributorCounts | null =
    fromServer ?? (typeof teams === 'number' && typeof people === 'number' ? { teams, people } : null);
  const links = contributors ? CONTRIBUTOR_LINKS.filter((link) => contributors[link.tab] > 0) : [];

  return (
    <header className={s.header}>
      <div className={s.headerText}>
        <h1 className={s.title}>Events</h1>
        <p className={s.lede}>
          {!contributors || !links.length ? (
            `${LEDE}.`
          ) : (
            <>
              {LEDE}, run by{' '}
              {links.map((link, index) => {
                const count = contributors[link.tab];
                return (
                  <Fragment key={link.tab}>
                    {index > 0 && ' and '}
                    <Link
                      href={link.href}
                      className={s.ledeContributors}
                      onClick={() => analytics.onEventsLedeContributorsClicked({ tab: link.tab })}
                    >
                      {`${count} ${count === 1 ? link.one : link.many}`}
                      {index === links.length - 1 && <ArrowBackIcon aria-hidden className={s.textLinkIcon} />}
                    </Link>
                  </Fragment>
                );
              })}
            </>
          )}
        </p>
      </div>
      {(mySubmissionsHref || share) && (
        <div className={clsx(s.headerActions, !mySubmissionsHref && s.headerActionsWide)}>
          {mySubmissionsHref && (
            <Link href={mySubmissionsHref} className={s.textLink}>
              My Submissions
              <ArrowBackIcon aria-hidden className={s.textLinkIcon} />
            </Link>
          )}
          {share && <div className={s.headerShare}>{share}</div>}
        </div>
      )}
    </header>
  );
}
