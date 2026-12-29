'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { LockIcon } from '@/components/icons';

import { DETAILS } from '../event-drawer-redesign/mocks';
import { venueOf } from '../event-drawer-redesign/format';
import local from '../home-refactor/HomeRefactorPrototype.module.scss';
import { day, month } from '../member-events-going/EventRow';

import { hasRealLogo, hostLogo } from './hostLogos';
import { FOCUS_COLORS, type CalEvent } from './mocks';
import s from './SidePlaces.module.scss';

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
 *  - "Who hosts" lived here until 2026-12-10; it is now the Event contributors section under the
 *    list (EventContributors.tsx).
 *
 * 2026-12-10, "we need to show this following list somewhere": Following lists the focus areas and
 * cities you follow (each followed from its own header), with how many events each has in scope. A
 * row is a shortcut: it filters the page to that area or city, where its header holds Following to
 * undo. The Followed pill (removed 2026-12-04) was a filter; this is the list itself.
 *
 * 2026-12-14: Browse beside the heading opens Focus areas & cities (BrowseFollows.tsx), the list of
 * everything you can follow. The card now shows with nothing followed too, so the door is always there.
 */
export interface FollowItem {
  /** A followed view: the focus areas and cities picked together (one of either is the smallest). */
  focus: string[];
  city: string[];
  key: string;
  /** Short: "Digital Human Rights +1 in Berlin" (the header's +N). */
  label: string;
  /** "Digital Human Rights + Economies & Governance in Berlin", for the row's accessible name and hover. */
  fullLabel: string;
  count: number;
  /** A calendar or a focus area opens its own page; without one the row filters the list in place. */
  href?: string;
  /** One of your calendars that only you can see. */
  locked?: boolean;
}

/** A team in Who hosts: how many of the events in view it hosts. */
export interface HostSummary {
  name: string;
  count: number;
}

export function SidePlaces({
  memberCity,
  nearEvents,
  askLocation,
  goingEvents,
  past = false,
  onOpen,
  onPickCity,
  following,
  activeFollow,
  onPickFollow,
  justAdded = null,
  incoming = null,
  browseHref,
  onCreate,
  hosts,
  onPickHost,
  contributorsHref,
}: {
  memberCity: string | null;
  /** The next events in the member's city; null when Near you doesn't apply. */
  nearEvents: CalEvent[] | null;
  /** No location on the profile: the ask instead of Near you. */
  askLocation: boolean;
  /** Upcoming events you're going to (or, on Past, the ones you went to). */
  goingEvents: CalEvent[];
  past?: boolean;
  onOpen: (uid: string, from: CalEvent[]) => void;
  onPickCity: (city: string) => void;
  following: FollowItem[];
  /** The follow the page is filtered to right now (`focus:AI & Robotics`, `city:Berlin`). */
  activeFollow: string | null;
  onPickFollow: (view: { focus: string[]; city: string[] }) => void;
  /** The calendar just followed or made (its `key`), and a nonce that replays the animation (the toast's Show). */
  justAdded?: { key: string; n: number; landed?: boolean } | null;
  /** A row the follow chip is flying to (followFlight.ts): it opens to make room, content hidden. */
  incoming?: string | null;
  /** The Calendars page, the list of what you can follow. */
  browseHref: string;
  /** Opens Create a calendar. */
  onCreate: () => void;
  /** Who hosts the events in view, most first; none = no card. */
  hosts?: HostSummary[];
  onPickHost?: (name: string) => void;
  /** The Event contributors page. */
  contributorsHref?: string;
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
            {goingEvents.length > goingShown.length
              ? `All ${goingEvents.length} on your profile`
              : 'See on your profile'}
          </Link>
        </section>
      )}

      {/* 2026-12-21, "not obvious what happens when you follow, especially on mobile": the whole card
          lights up in brand and fades back, the new row grows in (white on the tint), and the bell rings. The nonce in the key replays it when the toast's Show scrolls here. */}
      <section
        key={justAdded ? `pulse-${justAdded.n}` : 'card'}
        className={clsx(s.card, justAdded && s.cardPulse)}
        aria-labelledby="side-following"
        data-your-calendars
      >
        <div className={s.titleRow}>
          <h2 id="side-following" className={clsx(s.title, s.titleIcon)}>
            <BellGlyph ring={!!justAdded} />
            {/* "Your calendars" (2026-12-14 standup: the view became Schedule, so follows are calendars). */}
            Your calendars
          </h2>
          <Link href={browseHref} className={s.link}>
            Browse
          </Link>
        </div>
        {following.length === 0 && (
          /* Empty (2026-12-17): one line, as the card's other empties; Browse and Create a calendar are its doors. */
          <p className={s.empty}>No calendars yet. Subscribe to one to get notified about its new events and changes.</p>
        )}
        <ul className={s.rows}>
          {following.map((f) => {
            const active = activeFollow === f.key;
            const isNew = justAdded?.key === f.key;
            const body = (
              <>
                {/* A view's marks: each area's dot, then the pin when it has cities; a lock for a private one. */}
                <span className={s.followMark} aria-hidden>
                  {f.focus.map((area) => (
                    <span key={area} className={s.followDot} style={{ background: FOCUS_COLORS[area] }} />
                  ))}
                  {f.city.length > 0 && <PinIcon />}
                  {!f.focus.length && !f.city.length && <span className={s.followDot} />}
                </span>
                <span className={clsx(s.name, s.followName)}>{f.label}</span>
                {f.locked && <LockIcon width={12} height={12} aria-label="Private" className={s.lock} />}
                <span className={s.count}>
                  {f.count} {f.count === 1 ? 'event' : 'events'}
                </span>
              </>
            );
            const label = `${f.fullLabel}, ${f.count} ${f.count === 1 ? 'event' : 'events'}`;
            return (
              <li
                key={f.key}
                data-follow-key={f.key}
                className={clsx(
                  incoming === f.key && s.rowIncoming,
                  // After a flight the row is already open: it only glows, it doesn't grow again.
                  isNew && (justAdded?.landed ? s.rowLanded : s.rowNew),
                )}
              >
                {f.href ? (
                  <Link href={f.href} className={clsx(s.row, s.hostRow)} title={f.fullLabel} aria-label={label}>
                    {body}
                  </Link>
                ) : (
                  <button
                    type="button"
                    aria-current={active || undefined}
                    className={clsx(s.row, s.hostRow, active && s.rowActive)}
                    onClick={() => onPickFollow(f)}
                    title={f.fullLabel}
                    aria-label={label}
                  >
                    {body}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {/* Always here (2026-12-14, Anuj: "how would you know you can create a view for yourself?"). */}
        <button type="button" className={s.create} onClick={onCreate}>
          <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden>
            <path d="M9 3.75V14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M3.75 9H14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          Create a calendar
        </button>
      </section>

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

      {/* Who hosts, back in the pane (2026-12-17; it lived here 12-08 to 12-10, then became the
          contributors section under the list). It follows the list: with a focus area or a city
          picked, it ranks the teams behind those events. A row filters the list to that host. */}
      {hosts && hosts.length > 0 && (
        <section className={s.card} aria-labelledby="side-hosts">
          <h2 id="side-hosts" className={clsx(s.title, s.titleIcon)}>
            <PeopleGlyph />
            Who hosts
          </h2>
          <ul className={s.rows}>
            {hosts.map((h) => (
              <li key={h.name}>
                <button
                  type="button"
                  className={clsx(s.row, s.hostRow)}
                  onClick={() => onPickHost?.(h.name)}
                  aria-label={`${h.name}, ${h.count} ${h.count === 1 ? 'event' : 'events'}`}
                >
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
          {contributorsHref && (
            <Link href={contributorsHref} className={s.link}>
              See all contributors
            </Link>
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

/** Following's bell, drawn to the pair's rules (14px box, 1.5 stroke, heading ink). It rings on a new
 *  follow. (A bookmark was tried on 2026-12-21 and reverted the same day: the bell stays, the
 *  Follow buttons keep their plus.) */
function BellGlyph({ ring = false }: { ring?: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
      className={clsx(s.titleGlyph, ring && s.bellRing)}
    >
      <path d="M4 11.5V7.5a4 4 0 1 1 8 0v4l1 1H3l1-1Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M6.5 14h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** Who hosts' mark, drawn to the pair's rules (14px box, 1.5 stroke, heading ink). */
function PeopleGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden className={s.titleGlyph}>
      <circle cx="6" cy="5.5" r="2.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M2 13c.4-2.2 2-3.5 4-3.5s3.6 1.3 4 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M10.5 3.5a2.25 2.25 0 0 1 0 4.25M12 9.75c1 .5 1.7 1.6 2 3.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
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
