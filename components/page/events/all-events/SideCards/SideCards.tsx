import clsx from 'clsx';
import Link from 'next/link';
import { useId } from 'react';

import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import { ArrowUpRightIcon } from '@/components/icons';
import tile from '@/components/page/events/EventCards/EventCards.module.scss';
import { prefetchIntent } from '@/components/page/events/prefetchIntent';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { SIDE_EVENTS_SHOWN, type HostSummary } from '@/services/events/all-events.side';
import type { AllEventsItem } from '@/services/events/all-events.types';
import type { EventHostMatch } from '@/services/events/event-drawer.types';
import { hostHref } from '@/services/events/event-hosts';
import { eventTile } from '@/services/events/event-labels/eventTile';

import { placeText } from '../EventCard';
import card from '../NearYouCard/NearYouCard.module.scss';
import s from './SideCards.module.scss';

/** Where "See all contributors" leads: the events contributors page, until its redesign. */
export const EVENTS_CONTRIBUTORS_PATH = '/events/contributors';

/**
 * One event in a side card (Near you, You're going): the team profile's date tile (month over day), then the name over
 * the place. A press opens the event.
 */
export function SideEventRow({
  item,
  onOpen,
  onPrepare,
}: {
  item: AllEventsItem;
  onOpen: () => void;
  onPrepare: () => void;
}) {
  const date = eventTile(item.startDate, item.timezone);
  const place = placeText(item);
  return (
    <button
      type="button"
      data-event-uid={item.uid}
      className={card.row}
      onClick={onOpen}
      {...prefetchIntent(onPrepare)}
    >
      <span className={clsx(tile.dateTile, card.dateTile)} aria-hidden>
        <span className={tile.dateMonth}>{date.month}</span>
        <span className={tile.dateDay}>{date.day}</span>
      </span>
      <span className={card.text}>
        <span className={card.name}>{item.name}</span>
        {place && <span className={card.meta}>{place}</span>}
      </span>
    </button>
  );
}

/*
 * The two heading marks are one pair (the prototype, 2026-12-08): the same 14px box, the same 9-unit-wide drawing, the
 * same 1.5 stroke and the heading's black ink, so "They should feel different" without either reading bigger.
 */

/** Near you's pin (the location pills' pin). */
export function PinGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden className={s.titleGlyph}>
      <path
        d="M8 14s4.5-4.1 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 9.9 8 14 8 14Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="6.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/** You're going's tick (GoingTag's path), black: "make it simple text, just keep the checkmark but make it black". */
export function CheckGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden className={s.titleGlyph}>
      <path
        d="M3.5 8.5l3 3 6-6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * "You're going" (LAB-3576, the 2026-12-08 sync): the live and upcoming events the member said they're going to, the
 * soonest three, at the top of the List's side column (above the list below 1200px). On Past it is "You went", the most
 * recent first. Its link goes to the member's profile, whose Events section lists them all, so people learn the list
 * lives there too. Nothing when the list is empty.
 * Below 1200px it is the content of a tile (`inTile`, LAB-3823), which has the heading.
 */
export function GoingCard({
  events,
  past,
  profileHref,
  onOpen,
  onPrepare,
  onProfile,
  inTile = false,
}: {
  /** Already in order: soonest first, or on Past most recent first. */
  events: AllEventsItem[];
  past: boolean;
  profileHref: string;
  onOpen: (uid: string) => void;
  onPrepare: (uid: string) => void;
  onProfile: () => void;
  inTile?: boolean;
}) {
  // The cards render twice (side column, and above the list below 1200px): ids must differ.
  const id = useId();
  if (!events.length) return null;
  const shown = events.slice(0, SIDE_EVENTS_SHOWN);
  const body = (
    <>
      <ul className={card.rows}>
        {shown.map((item) => (
          <li key={item.uid}>
            <SideEventRow item={item} onOpen={() => onOpen(item.uid)} onPrepare={() => onPrepare(item.uid)} />
          </li>
        ))}
      </ul>
      <Link href={profileHref} className={card.link} onClick={onProfile}>
        {events.length > shown.length ? `All ${events.length} on your profile` : 'See on your profile'}
      </Link>
    </>
  );
  if (inTile) return body;
  return (
    <section className={card.card} aria-labelledby={id} data-side-card>
      <h2 id={id} className={clsx(card.title, s.titleIcon)}>
        <CheckGlyph />
        {past ? 'You went' : "You're going"}
      </h2>
      {body}
    </section>
  );
}

/**
 * "Who hosts" (LAB-3576, the 2026-12-08 sync): the event contributors folded into this page. The hosts with the most
 * events from a year ago on, each with its logo (a generated mark without one), name and count. A row filters the list
 * by that host; "See all contributors" goes to the contributors page. The prototype's "N members hosted or spoke" line
 * is left out.
 *
 * LAB-3639: a host the directory matches shows its match picture (a member's photo round, a team's logo square) and ends
 * with an arrow that opens its profile in a new tab. The arrow sits over the row's end, beside the row's button (a link
 * can't be inside a button), so the row still filters. Once one row has it, every row keeps room for it, so the counts
 * line up.
 */
export function HostsCard({
  hosts,
  onPickHost,
  onContributors,
  onHostProfile,
}: {
  hosts: HostSummary[];
  onPickHost: (name: string) => void;
  onContributors: () => void;
  /** LAB-3639: a press on a matched host's arrow, for analytics. */
  onHostProfile?: (kind: EventHostMatch['kind']) => void;
}) {
  const id = useId();
  if (!hosts.length) return null;
  const withArrows = hosts.some((host) => host.match);
  return (
    <section className={card.card} aria-labelledby={id}>
      <h2 id={id} className={card.title}>
        Who hosts
      </h2>
      <ul className={clsx(card.rows, withArrows && s.withArrows)}>
        {hosts.map((host) => {
          const match = host.match;
          return (
            // Namesakes linked to two profiles are two rows (LAB-3655): key by the profile when there is one.
            <li key={match ? `${match.kind}:${match.uid}` : `name:${host.name}`} className={s.hostItem}>
              <button type="button" className={clsx(card.row, s.hostRow)} onClick={() => onPickHost(host.name)}>
                {/* A team's mark: the rounded square every team list in the product uses; a member's photo is round. */}
                <SmallPhoto
                  size={28}
                  className={clsx(s.teamLogo, match?.kind === 'member' && s.memberPhoto)}
                  src={match?.image || host.logo || getDefaultAvatar(host.name)}
                  alt=""
                  width={28}
                  height={28}
                  loading="lazy"
                />
                <span className={clsx(card.name, s.hostName)}>{host.name}</span>
                <span className={s.count}>
                  {host.count} {host.count === 1 ? 'event' : 'events'}
                </span>
              </button>
              {match && (
                <a
                  className={s.profileLink}
                  href={hostHref(match)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open ${host.name} profile`}
                  title={`Open ${host.name} profile`}
                  onClick={() => onHostProfile?.(match.kind)}
                >
                  <ArrowUpRightIcon width={16} height={16} aria-hidden />
                </a>
              )}
            </li>
          );
        })}
      </ul>
      <Link href={EVENTS_CONTRIBUTORS_PATH} className={card.link} onClick={onContributors}>
        See all contributors
      </Link>
    </section>
  );
}
