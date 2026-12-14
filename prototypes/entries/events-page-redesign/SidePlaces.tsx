'use client';

import clsx from 'clsx';
import Link from 'next/link';

import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';

import { DETAILS } from '../event-drawer-redesign/mocks';
import { venueOf } from '../event-drawer-redesign/format';
import local from '../home-refactor/HomeRefactorPrototype.module.scss';
import { day, month } from '../member-events-going/EventRow';
import { ATTENDEES } from '../member-events-going/mocks';

import { hasRealLogo, hostLogo } from './hostLogos';
import { type CalEvent } from './mocks';
import s from './SidePlaces.module.scss';

/** A team that hosted events, for the Who hosts card. */
export interface HostSummary {
  name: string;
  count: number;
}

/**
 * The List view's side pane, under the calendar.
 *
 * 2026-12-04 review: Near you moved here from the top ("most people won't have a lot of events to
 * show in a given city"). Browse by city was removed the same day.
 *
 * 2026-12-08 sync (Anuj, Vova, Polina), after Lucas's R&D mock:
 *  - "You're going": the events you said you're going to. Until now only your profile listed them.
 *    Past shows "You went". Its link goes to the profile, so people learn the list lives there too.
 *    ("Your plan", the mock's word, was rejected in the sync.)
 *  - "Who hosts": the event contributors section folded into this page instead of a separate page
 *    you have to click through to ("why would I go to another page for that?"). Teams AND people,
 *    because PL's contributors are both (the mock showed people only). A team row filters the list
 *    by that host; "See all contributors" goes to the existing page until its redesign.
 */
export function SidePlaces({
  memberCity,
  nearEvents,
  askLocation,
  goingEvents,
  past = false,
  hosts,
  onOpen,
  onPickCity,
  onPickHost,
}: {
  memberCity: string | null;
  /** The next events in the member's city; null when Near you doesn't apply. */
  nearEvents: CalEvent[] | null;
  /** No location on the profile: the ask instead of Near you. */
  askLocation: boolean;
  /** Upcoming events you're going to (or, on Past, the ones you went to). */
  goingEvents: CalEvent[];
  past?: boolean;
  /** Frequent hosts; omitted where the pane is inline above the list (phones, tablets). */
  hosts?: HostSummary[];
  onOpen: (uid: string, from: CalEvent[]) => void;
  onPickCity: (city: string) => void;
  onPickHost?: (host: string) => void;
}) {
  const goingShown = goingEvents.slice(0, 3);
  return (
    <div className={s.root}>
      {goingEvents.length > 0 && (
        <section className={s.card} aria-labelledby="side-going">
          {/* 2026-12-08, "they should feel different": each heading leads with its own mark, a tick for
              your plans and a pin for Near you. Plain heading text and a black tick ("make it simple
              text, just keep the checkmark but make it black"); the date tiles stay neutral. */}
          <h2 id="side-going" className={clsx(s.title, s.titleIcon)}>
            <CheckGlyph />
            {past ? 'You went' : "You're going"}
          </h2>
          <ul className={s.rows}>
            {goingShown.map((e) => (
              <li key={e.uid}>
                <EventRow event={e} withCity onOpen={() => onOpen(e.uid, goingEvents)} />
              </li>
            ))}
          </ul>
          <Link href="/prototypes/member-events-going" className={s.link}>
            {goingEvents.length > goingShown.length ? `All ${goingEvents.length} on your profile` : 'See on your profile'}
          </Link>
        </section>
      )}

      {nearEvents && memberCity && (
        <section className={s.card} aria-labelledby="side-near">
          <h2 id="side-near" className={clsx(s.title, s.titleIcon)}>
            <PinIcon />
            Near you in {memberCity}
          </h2>
          {nearEvents.length ? (
            <ul className={s.rows}>
              {nearEvents.map((e) => (
                <li key={e.uid}>
                  <EventRow event={e} onOpen={() => onOpen(e.uid, nearEvents)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className={s.empty}>Nothing coming up in {memberCity} yet.</p>
          )}
          {nearEvents.length > 0 && (
            <button type="button" className={s.link} onClick={() => onPickCity(memberCity)}>
              All {memberCity} events
            </button>
          )}
        </section>
      )}

      {askLocation && (
        <section className={s.card} aria-label="Events near you">
          <h2 className={s.title}>See events near you</h2>
          <p className={s.empty}>Add your location to your profile and we&apos;ll show what&apos;s coming up nearby.</p>
          <Link href="/prototypes/member-profile-edit" className={s.link}>
            Add location
          </Link>
        </section>
      )}

      {hosts && hosts.length > 0 && (
        <section className={s.card} aria-labelledby="side-hosts">
          <h2 id="side-hosts" className={s.title}>
            Who hosts
          </h2>
          <ul className={s.rows}>
            {hosts.map((h) => (
              <li key={h.name}>
                <button type="button" className={clsx(s.row, s.hostRow)} onClick={() => onPickHost?.(h.name)}>
                  {/* A team's mark: the rounded square every team list in the product uses. */}
                  <img
                    className={clsx(s.teamLogo, hasRealLogo(h.name) && s.logoOnDark)}
                    src={hostLogo(h.name)}
                    alt=""
                    width={28}
                    height={28}
                  />
                  <span className={s.name}>{h.name}</span>
                  <span className={s.count}>
                    {h.count} {h.count === 1 ? 'event' : 'events'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {/* People who hosted or spoke: the members half of the contributors section (mock faces). */}
          <p className={s.people}>
            <span className={s.facepile} aria-hidden>
              {ATTENDEES.slice(4, 8).map((a) => (
                <img key={a.uid} src={getDefaultAvatar(a.name)} alt="" width={20} height={20} />
              ))}
            </span>
            18 members hosted or spoke this year
          </p>
          <a href="/events/contributors" className={s.link}>
            See all contributors
          </a>
        </section>
      )}
    </div>
  );
}

/** The team page's event date tile (member-events-going TeamEventsSection): month over day, then name over venue. */
function EventRow({ event, withCity = false, onOpen }: { event: CalEvent; withCity?: boolean; onOpen: () => void }) {
  const detail = DETAILS[event.uid];
  const { venue } = venueOf(detail);
  return (
    <button type="button" className={clsx(s.row, s.nearRow)} onClick={onOpen}>
      <span className={clsx(local.dateTile, s.dateTile)} aria-hidden>
        <span className={local.dateMonth}>{month(event.startDate)}</span>
        <span className={local.dateDay}>{day(event.startDate)}</span>
      </span>
      <span className={s.nearText}>
        <span className={s.name}>{event.name}</span>
        <span className={s.meta}>
          {detail.mode === 'Virtual' ? 'Online' : withCity ? `${venue}, ${event.city}` : venue}
        </span>
      </span>
    </button>
  );
}

/* The two heading marks are one pair (2026-12-08, "are those checkmark and pin same width?"): the
   same 14px box, the same 9-unit-wide drawing, the same 1.5 stroke (the toolbar icons' weight) and
   the heading's black ink. The tick was stroke 2 and the pin 1.3 in grey, so the tick read bigger. */

/** The location pill's pin (EventsPageRedesignPrototype's PinIcon). */
function PinIcon() {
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

/** The going tick (GoingTag's path). */
function CheckGlyph() {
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
