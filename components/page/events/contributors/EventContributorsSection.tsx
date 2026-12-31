'use client';

import clsx from 'clsx';
import { motion, useReducedMotion } from 'framer-motion';
import Link from 'next/link';

import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import { useEventsAnalytics } from '@/analytics/events.analytics';
import type { ContributorsTab } from '@/services/events/contributors';
import type { ContributorsSummary } from '@/services/events/contributors.types';
import { useContributorsSummary } from '@/services/events/hooks/useContributorsSummary';
import { EVENTS_CONTRIBUTORS_PATH } from '@/components/page/events/all-events/SideCards/SideCards';

import s from './EventContributorsSection.module.scss';

const TILES: { key: ContributorsTab; href: string; title: string; line: string; noun: string }[] = [
  {
    key: 'teams',
    href: `${EVENTS_CONTRIBUTORS_PATH}?tab=teams`,
    title: 'Teams',
    line: "The teams behind the network's events, from Protocol Labs to the funds that sponsor them.",
    noun: 'teams',
  },
  {
    key: 'people',
    href: EVENTS_CONTRIBUTORS_PATH,
    title: 'People',
    line: 'Members who hosted, spoke at or sponsored an event. Open a profile to see what else they do.',
    noun: 'people',
  },
];

/* The mosaic's entrance (LAB-3648): the first time it scrolls into view, each picture fades in and rises 8px over
   300ms, 20ms after the one before. */
const CELL_VARIANTS = { hidden: { opacity: 0, y: 8 }, shown: { opacity: 1, y: 0 } };
const CELL_STAGGER_S = 0.02;

/** The summary's two tiles, or null for anything else (a body of another shape never paints a broken tile). */
const isSummary = (data: unknown): data is ContributorsSummary => {
  const d = data as ContributorsSummary | undefined;
  return !!d && typeof d.people?.total === 'number' && typeof d.teams?.total === 'number';
};

/**
 * "Event contributors" under the All Events List (LAB-3646, Polina's `EventContributors.tsx` tiles): a dark zone with
 * its horizon, the section head and two tiles, Teams and People, each opening its tab of `/events/contributors`. The
 * counts load after the page; the section shows nothing while they load or when they fail.
 */
export function EventContributorsSection() {
  const analytics = useEventsAnalytics();
  const { data } = useContributorsSummary();
  const reduceMotion = useReducedMotion();
  if (!isSummary(data)) return null;

  return (
    <div className={s.zone}>
      {/* A horizon between the events and the contributors. Decorative only. */}
      <div className={s.horizon} aria-hidden />
      <section className={s.root} aria-labelledby="event-contributors">
        <header className={s.head}>
          <div className={s.headText}>
            <h2 id="event-contributors" className={s.title}>
              Event contributors
            </h2>
            <p className={s.sub}>Teams and people who hosted, spoke at or sponsored an event</p>
          </div>
        </header>
        <ul className={s.tiles}>
          {TILES.map((tile) => {
            const summary = data[tile.key];
            return (
              <li key={tile.key}>
                <Link
                  href={tile.href}
                  className={s.tile}
                  onClick={() => analytics.onEventsContributorsTileClicked({ tile: tile.key })}
                >
                  <motion.span
                    className={s.mosaic}
                    aria-hidden
                    data-testid={`contributors-mosaic-${tile.key}`}
                    {...(reduceMotion
                      ? { initial: false }
                      : { initial: 'hidden', whileInView: 'shown', viewport: { once: true } })}
                  >
                    {summary.images.slice(0, 4).map((image, index) => (
                      <motion.span
                        key={image.uid}
                        className={clsx(s.tileCell, tile.key === 'teams' && s.tileLogo)}
                        {...(!reduceMotion && {
                          variants: CELL_VARIANTS,
                          transition: { duration: 0.3, ease: 'easeOut', delay: index * CELL_STAGGER_S },
                        })}
                      >
                        <SmallPhoto size={52} src={image.src} alt="" loading="lazy" />
                      </motion.span>
                    ))}
                  </motion.span>
                  <span className={s.tileText}>
                    <span className={s.tileTitle}>{tile.title}</span>
                    <span className={s.tileLine}>{tile.line}</span>
                    <span className={s.tileMeta}>
                      {summary.total} {tile.noun} · {summary.hosted} hosted an event
                    </span>
                  </span>
                  <span className={s.tileGo} aria-hidden>
                    <svg className={s.tileChevron} width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M6 3.5 10.5 8 6 12.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
