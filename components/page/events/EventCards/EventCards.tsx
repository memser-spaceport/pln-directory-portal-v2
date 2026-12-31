'use client';

import clsx from 'clsx';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import grey from '@/components/common/profile/DetailsSection/components/DetailsSectionGreyContentContainer/DetailsSectionGreyContentContainer.module.scss';
import { CheckIcon } from '@/components/icons';
import { prefetchIntent } from '@/components/page/events/prefetchIntent';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { eventTile } from '@/services/events/event-labels/eventTile';
import { eventDateText } from '@/services/events/event-labels/eventDateText';
import { eventRangeText } from '@/services/events/event-labels/eventRangeText';
import type { ProfileEventPerson, ProfileEventRole } from '@/services/events/profile-events.types';

import s from './EventCards.module.scss';

/*
 * The cards of the profile Events sections (LAB-3211): the member profile's (LAB-3217, LAB-3218) and the team
 * profile's (LAB-3219). Ported from `prototypes/entries/member-events-going/MemberEventsSection.tsx`.
 *
 * Dates are drawn in the event's own time zone, as All Events draws them.
 */

const ROLE_CLASS: Record<ProfileEventRole, string> = {
  Host: s.roleTagHost,
  Speaker: s.roleTagSpeaker,
  Sponsor: s.roleTagSponsor,
};

/** A role that isn't plain attendance, as a muted pill. */
export function EventRoleTag({ role }: { role: ProfileEventRole }) {
  return <span className={clsx(s.roleTag, ROLE_CLASS[role])}>{role}</span>;
}

/** "You're going too": a fact in text, not a second button. */
export function GoingMark({ label = 'Going' }: { label?: string }) {
  return (
    <span className={s.goingMark}>
      <CheckIcon aria-hidden="true" />
      {label}
    </span>
  );
}

/**
 * A group's cards: two columns, one on mobile. `columns={1}` keeps one column everywhere, every card the full width
 * (the member profile, LAB-3234, and the team profile, LAB-3240: no half-empty row, all cards one length).
 */
export function EventCardGrid({
  label,
  columns = 2,
  children,
}: {
  label: string;
  columns?: 1 | 2;
  children: ReactNode;
}) {
  return (
    <ul className={clsx(s.cards, columns === 1 && s.cardsSingle)} aria-label={label}>
      {children}
    </ul>
  );
}

export interface UpcomingEventCardProps {
  name: string;
  /** ISO timestamps. */
  startDate: string;
  endDate: string;
  timezone: string | null;
  city: string | null;
  /** Only roles that aren't plain attendance. */
  roles: ProfileEventRole[];
  /** Up to three. */
  faces: ProfileEventPerson[];
  /** The foot's count: "12 going" on a member, "3 from Lighthouse" on a team. */
  countLabel: string;
  /** The title's press, which covers the card: opens the event drawer. */
  onOpen: () => void;
  /**
   * Before the press: prefetch the event so the drawer opens filled. Called once the pointer has rested on the press for
   * `PREFETCH_DWELL_MS`, or at once on focus.
   */
  onIntent?: () => void;
  /** Top right, above the card's press (the owner's ⋯ menu). */
  menu?: ReactNode;
  /** The foot's right side, above the card's press ("You're going too"). */
  badges?: ReactNode;
}

/**
 * One upcoming event: date tile, title, then "range · city" (the tile already says a single day) and roles, and a foot
 * with faces and the count. The title is the card's one press; `menu` and `badges` sit above it.
 */
export function UpcomingEventCard({
  name,
  startDate,
  endDate,
  timezone,
  city,
  roles,
  faces,
  countLabel,
  onOpen,
  onIntent,
  menu,
  badges,
}: UpcomingEventCardProps) {
  const range = eventRangeText({ startDate, endDate, timezone });
  const when = range ?? eventDateText({ date: startDate, timezone, pattern: 'MMM d' });
  const tile = eventTile(startDate, timezone);
  const meta = [range, city].filter(Boolean).join(' · ');

  return (
    <li className={clsx(grey.root, s.card)}>
      <span className={s.dateTile} aria-hidden>
        <span className={s.dateMonth}>{tile.month}</span>
        <span className={s.dateDay}>{tile.day}</span>
      </span>

      <div className={s.cardBody}>
        <div className={s.cardHead}>
          <button
            type="button"
            className={s.cardTitle}
            onClick={onOpen}
            {...(onIntent && prefetchIntent(onIntent))}
            aria-label={`${name}, ${when}`}
          >
            {name}
          </button>
          {menu && <span className={s.cardMenu}>{menu}</span>}
        </div>

        {(meta || roles.length > 0) && (
          <div className={s.cardMeta}>
            {meta && <span>{meta}</span>}
            {roles.map((role) => (
              <EventRoleTag key={role} role={role} />
            ))}
          </div>
        )}

        <div className={s.cardFoot}>
          <span className={s.people}>
            {faces.length > 0 && (
              <span className={s.faces} aria-hidden>
                {faces.slice(0, 3).map((person) => (
                  <SmallPhoto
                    size={20}
                    loading="lazy"
                    key={person.uid}
                    className={s.face}
                    src={person.image || getDefaultAvatar(person.name)}
                    alt=""
                  />
                ))}
              </span>
            )}
            {countLabel}
          </span>
          {badges && <span className={s.cardBadges}>{badges}</span>}
        </div>
      </div>
    </li>
  );
}

export interface PastEventCardProps {
  name: string;
  /** ISO timestamp; the tile shows its month and year. */
  startDate: string;
  /** Null for a Demo Day, which has none. */
  timezone: string | null;
  city: string | null;
  /** Only roles that aren't plain attendance. */
  roles: ProfileEventRole[];
  /**
   * A highlighted contribution (a team's Demo Day): the PL gradient ring and a gradient pill naming it, and the whole
   * card links to its page. Plain past cards aren't links: the page production linked them to is admin-only.
   */
  featured?: { label: string; href: string };
}

/** One past event: month and year in the tile, then the name, the city and any role. */
export function PastEventCard(props: PastEventCardProps) {
  const { name, startDate, timezone, city, roles, featured } = props;
  return (
    <li className={clsx(grey.root, s.card, s.pastCard, featured && s.pastFeatured)}>
      <span className={s.dateTile}>
        <span className={s.dateMonth}>{eventTile(startDate, timezone).month}</span>
        <span className={clsx(s.dateDay, s.dateYear)}>
          {eventDateText({ date: startDate, timezone, pattern: 'yyyy' })}
        </span>
      </span>

      <div className={s.cardBody}>
        {featured ? (
          <Link href={featured.href} className={clsx(s.pastName, s.pastLink)}>
            {name}
          </Link>
        ) : (
          <span className={s.pastName}>{name}</span>
        )}
        {(featured || city || roles.length > 0) && (
          <div className={s.cardMeta}>
            {featured && <span className={clsx(s.roleTag, s.roleTagDemo)}>{featured.label}</span>}
            {city && <span>{city}</span>}
            {roles.map((role) => (
              <EventRoleTag key={role} role={role} />
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

/** The section body: the groups' stack. Without group labels it starts right under the section title. */
export function EventCardsPanel({ withLabels, children }: { withLabels: boolean; children: ReactNode }) {
  return <div className={clsx(s.panel, !withLabels && s.panelNoLabels)}>{children}</div>;
}

/** A group's small label ("Ana is going to", "Contributions"). `after` for the second group. */
export function EventGroupLabel({ after, children }: { after?: boolean; children: ReactNode }) {
  return <h3 className={clsx(s.groupLabel, after && s.groupLabelAfter)}>{children}</h3>;
}
