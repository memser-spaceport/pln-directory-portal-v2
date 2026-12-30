'use client';

/**
 * Calendars (`?page=calendars`, also `?page=follow`). 2026-12-14, first as "Focus areas & cities"
 * (Polina: "it shouldn't be calendar"); renamed the same day at the design standup: the events
 * page's Calendar view became Schedule, so the word was free, and Vova and Anuj agreed "Calendars"
 * reads better than Following (following sounds like a feed of updates).
 *
 * Sections, top to bottom:
 *  - Your calendars: always shown, with Create a calendar in its heading row, so a member who has
 *    picked no filter still learns they can make one (Anuj: "how would you know you can create a
 *    specific view for yourself?"). Lists the calendars you made (with who can see them) and the ones
 *    you follow.
 *  - Curated: the admins' calendars, each with its description (Lucas's mock, "Curated tells you").
 *    Admins get "New calendar" in the heading row (review band Viewer: Admin).
 *  - Focus areas: four cover cards, each with its definition (Anuj: "what is economies and
 *    governance"), each opening its own page (`?page=area&focus=`).
 *  - Cities: a compact grid; a city opens the events page filtered to it (its city header).
 *
 * Shell: production's My Submissions page classes (back, 32px title, 880px column), as `?page=mine`.
 */

import clsx from 'clsx';
import Link from 'next/link';
import { useState } from 'react';

import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/common/Button';
import { LockIcon } from '@/components/icons';
import page from '@/components/page/events/my-submissions/MySubmissionsPage.module.scss';

import { CoverArt } from '../events-shared/CoverArt';
import { EventImage } from '../events-shared/EventImage';
import { hasRealLogo, hostLogo } from './hostLogos';
import { FollowButton } from '../follow-shared/FollowButton';
import { FOCUS_DESCRIPTIONS, inCalendar, visibilityLabel, type Calendar } from './calendars';
import { CalendarsIntro } from './CalendarsIntro';
import { CityTile, type CityTileStyle } from './CityTile';
import { encodeMulti } from './eventsFilterStore';
import { FOCUS_AREAS, FOCUS_COLORS, FOCUS_PALETTES, focusAreasOf, upcomingCities, at, type CalEvent } from './mocks';
import s from './BrowseFollows.module.scss';

export type FollowViewLike = { focus: string[]; city: string[] };

export function BrowseFollows({
  backHref,
  todayIso,
  upcoming,
  followed,
  isFollowed,
  onToggle,
  labelOf,
  tileStyle,
  memberCity,
  mine,
  curated,
  isCuratedFollowed,
  onToggleCurated,
  onCreate,
  onEdit,
  admin,
}: {
  backHref: string;
  todayIso: string;
  /** Every upcoming event, for the counts. */
  upcoming: CalEvent[];
  /** Focus areas and cities you follow. */
  followed: FollowViewLike[];
  isFollowed: (v: FollowViewLike) => boolean;
  onToggle: (v: FollowViewLike) => void;
  /** The view's name, as the side pane and the toast write it. */
  labelOf: (v: FollowViewLike) => string;
  tileStyle: CityTileStyle;
  /** The member's profile city, listed first as Near you. */
  memberCity: string | null;
  /** Calendars the member made. */
  mine: Calendar[];
  /** The admins' calendars. */
  curated: Calendar[];
  isCuratedFollowed: (id: string) => boolean;
  onToggleCurated: (id: string) => void;
  /** Opens Create a calendar (curated = an admin's New calendar). */
  onCreate: (curated: boolean) => void;
  /** Opens a calendar you made in the same modal, which also holds Delete. */
  onEdit: (c: Calendar) => void;
  admin: boolean;
}) {
  const [introOpen, setIntroOpen] = useState(true);
  const matches = (e: CalEvent, v: FollowViewLike) =>
    (!v.focus.length || focusAreasOf(e.uid).some((f) => v.focus.includes(f))) &&
    (!v.city.length || v.city.includes(e.city));
  const count = (v: FollowViewLike) => upcoming.filter((e) => matches(e, v)).length;
  const calCount = (c: Calendar) => upcoming.filter((e) => inCalendar(e, c.filters)).length;
  const listHref = (v: FollowViewLike) => {
    const q = new URLSearchParams();
    if (v.focus.length) q.set('focus', encodeMulti(v.focus));
    if (v.city.length) q.set('city', encodeMulti(v.city));
    return `${backHref}?${q.toString()}`;
  };
  /** A single focus area has its own page; a city opens the list under its city header. */
  const hrefOf = (v: FollowViewLike) =>
    v.focus.length === 1 && !v.city.length ? areaHref(v.focus[0]) : listHref(v);
  const areaHref = (area: string) => `${backHref}?page=area&focus=${encodeURIComponent(area)}`;
  const calendarHref = (c: Calendar) => `${backHref}?page=calendar&id=${c.id}`;
  const allCities = upcomingCities(todayIso);

  /** "Jan 14": the next matching event's start. */
  const nextOf = (list: CalEvent[]) => {
    const first = [...list].sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
    return first ? at(first.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : null;
  };
  const metaOf = (list: CalEvent[]) => {
    const next = nextOf(list);
    return list.length ? `${list.length} upcoming${next ? ` · next ${next}` : ''}` : 'Nothing upcoming yet';
  };
  const countText = (n: number) => (n ? `${n} upcoming` : 'Nothing upcoming yet');

  /** A compact cell (Luma's city grid): mark, name over meta, an action. */
  const cell = (key: string, href: string, name: string, mark: React.ReactNode, meta: React.ReactNode, action: React.ReactNode) => (
    <li key={key} className={s.cell}>
      <Link href={href} className={s.cellLink} title={name}>
        <span className={s.mark} aria-hidden>
          {mark}
        </span>
        <span className={s.text}>
          <span className={s.name}>{name}</span>
          <span className={s.meta}>{meta}</span>
        </span>
      </Link>
      {action}
    </li>
  );

  const focusArt = (area: string) => <CoverArt seed={area} palette={FOCUS_PALETTES[area]} className={s.art} />;
  /** A calendar's mark: one area's art, else each area's dot on a quiet tile, else the calendar glyph. */
  const calendarMark = (c: Calendar) => {
    if (c.filters.focus.length === 1) return focusArt(c.filters.focus[0]);
    if (c.filters.focus.length > 1)
      return (
        <span className={s.dots}>
          {c.filters.focus.map((a) => (
            <span key={a} className={s.dot} style={{ background: FOCUS_COLORS[a] }} />
          ))}
        </span>
      );
    return <CoverArt seed={c.id} className={s.art} />;
  };
  const viewMark = (v: FollowViewLike) =>
    v.focus.length === 1 ? focusArt(v.focus[0]) : <CityTile city={v.city[0]} size={40} variant={tileStyle} />;

  // The member's own city leads, marked Near you (Luma's Discover opens on the reader's region).
  const cities = [...allCities].sort((a, b) => Number(b.city === memberCity) - Number(a.city === memberCity));
  const followedCurated = curated.filter((c) => isCuratedFollowed(c.id));
  const yoursCount = mine.length + followedCurated.length + followed.length;

  return (
    <div className={clsx(page.page, s.pageGlow)}>
      <div className={page.container}>
        <BackButton to={backHref} forceTo className={page.back} />
        <header className={s.header}>
          <h1 className={page.title}>Calendars</h1>
          {/* The intro card says this sentence as its first step, so the lede shows only once it's closed. */}
          {/* 2026-12-21 standup (Anuj): say what following gets you, notifications for new events and changes. */}
          {!introOpen && (
            <p className={s.lede}>
              Subscribe to a calendar to get notified about its new events and changes to existing ones. Find one below,
              or create your own.
            </p>
          )}
        </header>
        {introOpen && <CalendarsIntro onClose={() => setIntroOpen(false)} />}

        {/* Always shown, so Create a calendar is always one press away. */}
        <section className={s.section} aria-labelledby="cal-yours">
          <div className={s.headingRow}>
            <h2 id="cal-yours" className={s.heading}>
              Your calendars {yoursCount > 0 && <span className={s.headingCount}>{yoursCount}</span>}
            </h2>
            <Button style="border" variant="primary" size="s" onClick={() => onCreate(false)}>
              <PlusGlyph />
              Create a calendar
            </Button>
          </div>
          {yoursCount === 0 ? (
            /* Empty (2026-12-17): the DS EmptyState (pl-design-system/components/EmptyState), transcribed:
               icon tile, title, description. No action of its own: Create a calendar sits in the heading
               row above and every Follow is in the sections below, so a third button would repeat them. */
            <div className={s.empty}>
              <span className={s.emptyIcon} aria-hidden>
                <CalendarGlyph />
              </span>
              <p className={s.emptyTitle}>No calendars yet</p>
              <p className={s.emptyText}>
                Subscribe to a calendar to get notified when it adds an event or an event in it changes. Find one
                below by focus area or city, or create your own from any mix of focus areas, cities and
                hosts.
              </p>
            </div>
          ) : (
            <ul className={s.grid}>
              {mine.map((c) =>
                cell(
                  `m-${c.id}`,
                  calendarHref(c),
                  c.name,
                  calendarMark(c),
                  <>
                    <span className={s.visibility}>
                      {c.visibility === 'private' && <LockIcon width={12} height={12} aria-hidden />}
                      {visibilityLabel(c.visibility)}
                    </span>{' '}
                    · {countText(calCount(c))}
                  </>,
                  // Where the calendars you follow have Subscribed: yours is edited, not unfollowed.
                  <Button style="border" variant="neutral" size="xs" onClick={() => onEdit(c)} aria-label={`Edit ${c.name}`}>
                    Edit
                  </Button>,
                ),
              )}
              {followedCurated.map((c) =>
                cell(
                  `c-${c.id}`,
                  calendarHref(c),
                  c.name,
                  calendarMark(c),
                  <>Curated · {countText(calCount(c))}</>,
                  <FollowButton verb="subscribe" following onClick={() => onToggleCurated(c.id)} name={c.name} size="xs" bell secondary />,
                ),
              )}
              {followed.map((v) =>
                cell(
                  `f-${labelOf(v)}`,
                  hrefOf(v),
                  labelOf(v),
                  viewMark(v),
                  countText(count(v)),
                  <FollowButton verb="subscribe" following onClick={() => onToggle(v)} name={labelOf(v)} size="xs" bell secondary />,
                ),
              )}
            </ul>
          )}
        </section>

        {/* Hidden while there are none to show (SHOW_CURATED in the page, 2026-12-22). */}
        {curated.length > 0 && (
        <section className={s.section} aria-labelledby="cal-curated">
          <div className={s.headingRow}>
            <h2 id="cal-curated" className={s.heading}>
              Curated
            </h2>
            {admin && (
              <Button style="border" variant="primary" size="s" onClick={() => onCreate(true)}>
                <PlusGlyph />
                New calendar
              </Button>
            )}
          </div>
          <ul className={s.curated}>
            {curated.map((c) => {
              const list = upcoming.filter((e) => inCalendar(e, c.filters));
              const curator = c.filters.host[0];
              const covers = list.slice(0, 3);
              return (
                <li key={c.id} className={s.curatedCard}>
                  <Link href={calendarHref(c)} className={s.curatedLink}>
                    {/* What's inside, before the words (Telescope's collections, Mobbin's community
                        collections): the calendar's next events, fanned. Still on hover. */}
                    <span className={s.curatedPreview} aria-hidden>
                      {covers.map((e, i) => {
                        const area = focusAreasOf(e.uid)[0];
                        return (
                          <span key={e.uid} className={clsx(s.curatedCover, s[`curatedCover${i}`])}>
                            <EventImage uid={e.uid} palette={area ? FOCUS_PALETTES[area] : undefined} />
                          </span>
                        );
                      })}
                    </span>
                    <span className={s.curatedBody}>
                      <span className={s.cardName}>{c.name}</span>
                      <span className={clsx(s.description, s.curatedDescription)}>{c.description}</span>
                      {curator && (
                        <span className={s.curator}>
                          <img className={clsx(s.curatorLogo, hasRealLogo(curator) && s.curatorLogoDark)} src={hostLogo(curator)} alt="" />
                          Curated by {curator}
                        </span>
                      )}
                    </span>
                  </Link>
                  <span className={s.curatedFoot}>
                    <span className={s.curatedCount}>
                      <span className={s.curatedCountNum}>{countText(list.length)}</span>
                      {nextOf(list) && <span className={s.meta}>Next {nextOf(list)}</span>}
                    </span>
                    <FollowButton verb="subscribe"
                    following={isCuratedFollowed(c.id)}
                    onClick={() => onToggleCurated(c.id)}
                    name={c.name}
                    size="s"
                    bell
                    secondary
                  />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
        )}

        {/* Focus areas as cover cards (Behance's topic picker, Lukas's mock), each with its definition. */}
        <section className={s.section} aria-labelledby="cal-focus">
          <h2 id="cal-focus" className={s.heading}>
            Focus areas
          </h2>
          <ul className={s.cards}>
            {FOCUS_AREAS.map((area) => {
              const v = { focus: [area], city: [] };
              const list = upcoming.filter((e) => matches(e, v));
              return (
                <li key={area} className={s.card}>
                  <Link href={areaHref(area)} className={s.cardLink}>
                    <span className={s.cover} aria-hidden>
                      {focusArt(area)}
                    </span>
                    <span className={s.cardBody}>
                      <span className={s.cardName}>{area}</span>
                      <span className={s.description}>{FOCUS_DESCRIPTIONS[area]}</span>
                      <span className={s.meta}>{metaOf(list)}</span>
                    </span>
                  </Link>
                  <div className={s.cardFoot}>
                    <FollowButton verb="subscribe"
                      following={isFollowed(v)}
                      onClick={() => onToggle(v)}
                      name={area}
                      size="s"
                      bell
                      secondary
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={s.section} aria-labelledby="cal-cities">
          <h2 id="cal-cities" className={s.heading}>
            Cities
          </h2>
          <ul className={s.grid}>
            {cities.map((c) => {
              const v = { focus: [], city: [c.city] };
              return cell(
                c.city,
                listHref(v),
                c.city,
                <CityTile city={c.city} size={40} variant={tileStyle} nextDate={c.startDate} />,
                <>
                  {c.city === memberCity && <span className={s.note}>Near you · </span>}
                  {countText(count(v))}
                </>,
                <FollowButton verb="subscribe" following={isFollowed(v)} onClick={() => onToggle(v)} name={c.city} size="xs" bell secondary />,
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

/** The DS EmptyState's 32px line icon, drawn as a calendar (same box, 1.5 stroke, currentColor). */
const CalendarGlyph = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden>
    <rect x="5" y="7" width="22" height="20" rx="2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M5 13h22" stroke="currentColor" strokeWidth="1.5" />
    <path d="M11 4.5v5M21 4.5v5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M11 18.5h4M11 22.5h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Submit a Deal's bare plus (no circle), as on Submit an event. */
const PlusGlyph = () => (
  <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden className={clsx(s.plus)}>
    <path d="M9 3.75V14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M3.75 9H14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);
