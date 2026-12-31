'use client';

import clsx from 'clsx';
import Link from 'next/link';

import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import {
  contributorEventLine,
  contributorRoleLine,
  contributorSubLine,
  isPerson,
} from '@/services/events/contributors';
import type { Contributor } from '@/services/events/contributors.types';
import { FOCUS_AREA_COLORS, focusAreaName, sortFocusAreas } from '@/services/events/focus-areas';
import { PAGE_ROUTES } from '@/utils/constants';

import s from './ContributorCard.module.scss';

const TEAM_DEFAULT_LOGO = '/icons/team-default-profile.svg';

/**
 * One contributor on the Event contributors page (LAB-3646): photo (round) or logo (square), name, a person's
 * "Role · Team", the city, the focus areas, how they contributed, then the event count and their last (or next) event.
 * The whole card opens the member's or the team's profile.
 */
export function ContributorCard({
  contributor,
  now,
  onOpen,
}: {
  contributor: Contributor;
  now: number;
  onOpen?: () => void;
}) {
  const person = isPerson(contributor);
  const image = person
    ? contributor.image || getDefaultAvatar(contributor.name)
    : contributor.logo || TEAM_DEFAULT_LOGO;
  const href = `${person ? PAGE_ROUTES.MEMBERS : PAGE_ROUTES.TEAMS}/${contributor.uid}`;
  const sub = contributorSubLine(contributor);
  const eventLine = contributorEventLine(contributor, now);
  const focus = sortFocusAreas(contributor.focusAreas);

  return (
    <Link href={href} className={s.card} onClick={onOpen}>
      <span className={s.top}>
        <span className={clsx(s.avatar, person && s.avatarRound)}>
          <SmallPhoto size={48} src={image} alt="" loading="lazy" />
        </span>
        <span className={s.who}>
          <span className={s.name}>{contributor.name}</span>
          {sub && <span className={s.sub}>{sub}</span>}
        </span>
      </span>
      {contributor.city && (
        <span className={s.city}>
          <PinGlyph />
          {contributor.city}
        </span>
      )}
      {focus.length > 0 && (
        <span className={s.focus}>
          {focus.map((code) => (
            <span key={code} className={s.focusItem}>
              <span className={s.dot} style={{ background: FOCUS_AREA_COLORS[code] }} aria-hidden />
              {focusAreaName(code)}
            </span>
          ))}
        </span>
      )}
      <span className={s.roles}>{contributorRoleLine(contributor)}</span>
      <span className={s.foot}>
        <span>
          <strong className={s.count}>{contributor.events}</strong> {contributor.events === 1 ? 'event' : 'events'}
        </span>
        {eventLine && <span className={s.last}>{eventLine}</span>}
      </span>
    </Link>
  );
}

function PinGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 9.8 8 14 8 14Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="6.5" r="1.6" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}
