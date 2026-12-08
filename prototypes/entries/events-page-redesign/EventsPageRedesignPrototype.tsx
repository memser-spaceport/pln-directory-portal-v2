'use client';

/**
 * REUSE MAP — events-page-redesign
 *
 * Mobbin references (2026-11-16):
 *   Luma Discover ........ "Explore local events" city tiles → Browse by city.
 *   Luma / Partiful grid . event cards with the picture on top → the Near you tiles (the Tiles view was dropped 2026-11-18).
 *   Luma calendar list ... day headers, card = time / title / host / place / facepile → List.
 *   Luma side peek ....... a row opens a drawer, the page stays behind → EventDrawer.
 *   Events app (pln-events) month grid → Calendar · Month (transcribed via event-drawer-redesign).
 *   LabWeek 2023 schedule (23.labweek.io/schedule) → Calendar · Schedule: a strip of days, one
 *                          day at a time, times in the event's local zone.
 *   Filters: the directory's left rail (Teams / Members): DashboardPagesLayout +
 *                          FiltersSidePanel + FilterSection + GenericCheckboxList /
 *                          GenericFilterToggle, holding the events app's own filters in full.
 *                          Phones: MobileFilterWrapper's Filters pill + sheet.
 *
 * Nov 16 design standup (Anuj, Polina), applied 2026-11-17:
 *   1. The rail is closed by default (desktop). The door is a "Filters" button in the results
 *      toolbar, always visible, with the applied count; while the rail is closed every applied
 *      filter shows as a removable chip under the toolbar, so filtering is never invisible (the
 *      events app's collapsed rail failed because its closed state said nothing). Open, it is the
 *      same FiltersSidePanel as Teams / Members, with "Hide" in its header. `?filters=open`.
 *   2. "Gatherings" is gone. The top band is "Browse by city": the main cities (most upcoming
 *      events first). A city scopes the page: a city header (back to all cities, name, count,
 *      dates, local time zone) replaces the band, and every view shows that city only. The rail's
 *      City filter is the same selection (`?city=Lisbon` lands scoped).
 *   3. Landing: `?event=<uid>` opens that event's drawer and marks its tile / row / bar /
 *      block in whichever view, scrolled into view; the calendar opens on its month / day.
 *      Opening any event writes `?event=` so the address is shareable. A plain landing leads
 *      with "Near <city>": the next events where the member lives (mock profile location,
 *      `?location=none` for a member without one: the slot asks for a location instead, with
 *      Add location → the profile editor; a review-band switch flips the two).
 *   4. Views: List (default) · Calendar · Map. Tiles was dropped 2026-11-18 (same events, same order, same facts as List).
 *   5. Calendar has two modes, Month (the events app's grid) and Schedule (LabWeek day).
 *   6. Contrast pass: meta text is secondary ink (#455468, 7.9:1), never tertiary (3:1).
 *
 * 2026-12-03, after the PL Events mock (Discover / Calendars / People / Hosting) was shared:
 *   7. Focus areas up top: a pill row under the toolbar, in every view. Focus area is now the
 *      network's five areas; the old list's formats moved to a Format filter in the rail.
 *   8. Following: you follow a focus area (from its pill) or a city (from its header), not a
 *      "calendar" (Calendar is a view here). The Followed pill shows your follows' events.
 *   9. List view's side column: a small month that marks the day at the top of the list and
 *      jumps the list to any day with events.
 *  10. Past opens on the 10 most recent ("Most recent" in the year pill); one press shows all.
 *
 * 2026-12-08 sync (Anuj, Vova, Polina) on Lucas's R&D mock, the "this week" list:
 *  11. Quick filters on top: Location joins Focus area as a second pill row; the rail is closed by
 *      default again, behind "More filters" (its badge counts only what the two rows don't show).
 *  12. Submit an event never scrolls away: the sticky toolbar from 1024px, the sticky filter bar
 *      below it (it used to sit opposite the title on phones).
 *  13. Side pane: You're going (You went on Past) with a link to the profile; Who hosts, the event
 *      contributors folded into this page (teams and people; a team filters by host).
 *  14. Past events: a dashed bar above the live list ("Show the 10 most recent past events") unfolds
 *      them above a "Today · Dec 8" rule, as the R&D mock draws it, and scrolls the rule to mid-screen
 *      so the live list stays in view below. Past cards: dashed, unfilled, grey picture. Review
 *      `?pastDoor=tab` keeps the earlier door (the bar switches to the Past tab). No "Full archive".
 *  18. Sticky head: toolbar, phone filter bar, focus row and location row stick as one measured block.
 *  17. My Submissions (`?page=mine`): production's /events/mine, transcribed; door in the page header.
 *  15. Share: once filters are applied, the job board's filtered-view banner (JobAlertShell) says the
 *      view can be shared, with Copy link and Embed.
 *  16. Review band "Map": In the switch | Under More (`?mapDoor=more`), to compare.
 *  Not this iteration: following a grouping of filters, filters inside the embed.
 *
 * Imported, not forked:
 *   EventDrawer ............ event-drawer-redesign (do not edit there; imported only).
 *   Month grid classes ..... event-drawer-redesign/EventsCalendarPage.module.scss.
 *   Events + details + thumbs  event-drawer-redesign/mocks (one list).
 *   Going store ............ member-events-going/goingStore ('owner').
 *   DS: Button, Badge; icons; getDefaultAvatar facepile; FilterCount (the rail's own badge).
 *   Nav: PrototypeNavBar / PrototypeMobileNav; FollowToast for the "you're going" toast.
 *
 * Replaces on /events/all: the "Event Calendar" header with two ShadowButtons over an iframe
 * of the events app. Everything here is mocked.
 */

import clsx from 'clsx';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import btn from '@/components/common/Button/Button.module.scss';
import { getSubmitEventUrl } from '@/utils/irl-submit-url';
import { MobileFilterWrapper } from '@/components/common/filters/MobileFilterWrapper';
import DashboardPagesLayout from '@/components/core/dashboard-pages-layout/DashboardPagesLayout';
import FilterCount from '@/components/ui/filter-count';
import { SortDropdown } from '@/components/common/filters/SortDropdown';
// The product's "Live" status pill (AI Apps deploy logs), reused for events under way.
import logs from '@/components/page/ai-apps/AiAppsPage/components/DeploymentLogsModal/DeploymentLogsModal.module.scss';
import { ArrowBackIcon, ArrowUpRightIcon, CheckIcon, CloseIcon, GlobeIcon } from '@/components/icons';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { hasRealLogo, hostLogo } from './hostLogos';

import { useHeaderSearch } from '../home-ai-ask/useHeaderSearch';
import { FollowToast } from '../follow-shared/FollowToast';
import { FollowButton } from '../follow-shared/FollowButton';
// Production's news filter pills (Home's TeamNews row), sized up for this page in .focusPill.
import news from '@/components/page/home/TeamNews/TeamNews.module.scss';
import { PrototypeMobileNav } from '../nav-shared/PrototypeMobileNav';
import { PrototypeNavBar } from '../nav-shared/PrototypeNavBar';
import home from '../home-v2/HomeV2Prototype.module.scss';
import feed from '../newsfeed/Newsfeed.module.scss';
import v0 from '../newsfeed-v0/NewsfeedV0.module.scss';
import { useGoing } from '../member-events-going/goingStore';
import { ATTENDEES } from '../member-events-going/mocks';
import going_s from '../member-events-going/MemberEventsGoing.module.scss';
import { EventDrawer, type EventNotice } from '../event-drawer-redesign/EventDrawer';
import { AccessIcon, ACCESS_FACT } from '../event-drawer-redesign/AccessIcon';
import { EventImage } from '../events-shared/EventImage';
import { GoingTag } from '../events-shared/GoingTag';
import { startTime, venueOf } from '../event-drawer-redesign/format';

import {
  CAL_EVENTS,
  DETAILS,
  FACETS,
  FOCUS_AREAS,
  FOCUS_COLORS,
  MAIN_CITY_COUNT,
  MEMBER_LOCATION,
  at,
  dayHeading,
  dayOfSpan,
  eventByUid,
  focusAreasOf,
  isLive,
  isUpcoming,
  iso,
  listDay,
  matchesFilters,
  matchesQuery,
  spanLabel,
  upcomingCities,
  zoneOf,
  type CalEvent,
  type CitySummary,
  type EventFilters,
} from './mocks';
import { EventsCalendar, type CalMode } from './EventsCalendar';
import { EventsFilterView } from './EventsFilterView';
import bannerStyles from '@/prototypes/components/PrototypeBanner/PrototypeBanner.module.scss';
import { CITY_TILE_STYLES, CityTile, toCityTileStyle, type CityTileStyle } from './CityTile';
import { EmbedModal } from './EmbedModal';
import { ShareViewMenu } from './ShareViewMenu';
import { ShareViewBanner } from './ShareViewBanner';
import { MoreViewsMenu } from './MoreViewsMenu';
import { MySubmissions } from './MySubmissions';
import { SidePlaces, type HostSummary } from './SidePlaces';
import { EventsMap } from './EventsMap';
import { FocusPreferProvider, FocusTags, useFocusPalette } from './FocusColor';
import {
  COUNTED_PARAMS,
  countAppliedFilters,
  decodeMulti,
  encodeMulti,
  useEventsFilterStore,
} from './eventsFilterStore';
import s from './EventsPageRedesignPrototype.module.scss';

/* Three views (2026-11-18): Tiles was dropped. It showed the same events in the same order with
   the same facts as List, only with a bigger picture; List also answers "when" with its date column.
   The tile card lives on where pictures help browsing: Near you. */
type View = 'list' | 'calendar' | 'map';

const VIEW_OPTIONS: { value: View; label: string }[] = [
  { value: 'list', label: 'List' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'map', label: 'Map' },
];

/* Production's own builder: through the events portal's LabOS sign-in, so a signed-in member isn't
   asked to log in again. IRL_SUBMIT_FORM_URL isn't readable client-side, so its value is passed in. */
/** Past opens on this many of the latest events (2026-12-03, "the last 10 or so"). */
const RECENT_PAST = 10;

const SUBMIT_HREF = getSubmitEventUrl('https://irl.os.pl.xyz/events');

type OpenOn = 'event' | 'attendees';
type OpenEvent = (uid: string, from: CalEvent[], on?: OpenOn) => void;

export default function EventsPageRedesignPrototype() {
  const [today, setToday] = useState<Date | null>(null);
  // Desktop and tablet-landscape open the calendar on Month; phones on Week (7 columns don't fit).
  const [wide, setWide] = useState(false);
  useEffect(() => {
    setWide(window.matchMedia('(min-width: 960px)').matches);
    setToday(new Date());
  }, []);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  /** One writer for the page's own URL params (view, cal, filters, event). */
  const setUrl = (patch: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(patch).forEach(([key, value]) => (value === null ? params.delete(key) : params.set(key, value)));
    const q = params.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };

  const viewParam = searchParams.get('view');
  // List is the default (old ?view=tiles links land on it too).
  const view: View = viewParam === 'calendar' || viewParam === 'map' ? viewParam : 'list';
  const setView = (next: View) => setUrl({ view: next === 'list' ? null : next });
  // Month is the default on desktop (2026-11-20), Week on phones; `?cal=` overrides either way.
  const calParam = searchParams.get('cal');
  const calMode: CalMode = calParam === 'month' || calParam === 'week' ? calParam : wide ? 'month' : 'week';
  const setCalMode = (next: CalMode) => setUrl({ cal: next });
  // The calendar's month (2026-11-26): `?month=2026-03`, written by its steppers and month picker.
  const monthParam = view === 'calendar' ? searchParams.get('month') : null;
  // `?embed=1`: the view alone, for an iframe on another site (the Embed button builds the link).
  const embed = searchParams.get('embed') === '1';
  const [embedOpen, setEmbedOpen] = useState(false);
  const [drawerOn, setDrawerOn] = useState<OpenOn>('event');
  /* Upcoming | Past (2026-11-25, Luma's calendar page): List and Map show one or the other.
     Calendar keeps the same tabs (2026-11-26: swapping them for an "All events" title read as the
     toolbar changing under you). There the tab follows the calendar, not the URL: stepping into a
     month or week that ended before today selects Past, stepping back selects Live & upcoming, and
     a press on a tab moves the calendar (Past → the latest past event, Live & upcoming → today). */
  const past = searchParams.get('when') === 'past' && view !== 'calendar';
  const [calPast, setCalPast] = useState(false);
  const [calJump, setCalJump] = useState<{ to: 'today' | 'past'; seq: number } | null>(null);
  /* List, with the past open above the Today rule (2026-12-08, "when you start scrolling on top to
     past it should switch to past tab instantly"): the tabs follow the scroll, as they follow the
     month in Calendar. Past is selected as soon as past events reach the top of the list (the Today
     rule is below the sticky head); scrolling back under Today selects Live & upcoming. */
  const [listPast, setListPast] = useState(false);
  const setPast = (next: boolean) => {
    if (view === 'calendar') {
      setCalJump((j) => ({ to: next ? 'past' : 'today', seq: (j?.seq ?? 0) + 1 }));
      return;
    }
    // Live & upcoming pressed while the open past is in view: bring the live list up under the head.
    if (!next && listPast && !past) {
      document.querySelector('[data-live-start]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setUrl({ when: next ? 'past' : null });
  };
  const shownPast = view === 'calendar' ? calPast : past || (view === 'list' && listPast);
  // Past's year picker (2026-11-25): `?year=2025` or `all`; no param is the most recent ten (2026-12-03).
  const year = past ? searchParams.get('year') : null;
  const setYear = (next: string) => setUrl({ year: next === 'recent' ? null : next });
  /* Closed by default again (2026-12-08 sync): focus area and location are quick filters on top, so
     the rail is the rest, behind "More filters" ("people who want to see more filters can click"). It
     had been open by default since the 12-04 review, when the rail was the only place to filter by
     area or city. `?filters=open` lands with it open. */
  const railOpen = searchParams.get('filters') === 'open';
  const setRailOpen = (open: boolean) => setUrl({ filters: open ? 'open' : null });
  // Review: where Map lives (2026-12-08, "hide the map view under More", to compare). `?mapDoor=more`.
  const mapInMore = searchParams.get('mapDoor') === 'more';
  // Where the bar's past goes (2026-12-08). Default since the user picked it: the mock as drawn,
  // unfolded above a Today rule on Live & upcoming. `?pastDoor=tab` keeps the Past-tab door to compare.
  const pastAboveToday = searchParams.get('pastDoor') !== 'tab';
  // Review: the head's ground (2026-12-08). `?head=white`: title, toolbar and pill rows on white.
  const headWhite = searchParams.get('head') === 'white';

  /* The sticky head (2026-12-08, "focus area tabs and location tabs should also be sticky"): the
     toolbar, the phone filter bar and both pill rows stick as one block. Its height changes (rows
     wrap, the year pill comes and goes), so it is measured: `--events-stuck` is where its bottom
     rests once stuck, and the date column, the side calendar and the scroll targets sit under it.
     Below 1024 the block's top is pulled up by the When tabs' height, so the tabs slide under the
     nav and only the filter bar and the rows stay. `headStuck` draws the shadow once it floats. */
  const [headEl, setHeadEl] = useState<HTMLDivElement | null>(null);
  const [stuckBottom, setStuckBottom] = useState<number | null>(null);
  const [headTop, setHeadTop] = useState(80);
  const [headStuck, setHeadStuck] = useState(false);
  useEffect(() => {
    if (!headEl) return;
    /* Phones and tablets (2026-12-08 review: the stuck block took 196 of 844px on a phone). There
       the pill rows sit above the Filters bar (CSS order), and while you scroll down the block slides
       further up so only the Filters bar stays under the nav; scrolling up brings the rows back.
       Only `top` changes, never the block's height, so nothing in the list moves. */
    let collapsed = false;
    let lastY = document.body.scrollTop;
    const measure = () => {
      const desktop = window.matchMedia('(min-width: 1024px)').matches;
      const tabs = headEl.querySelector<HTMLElement>('[data-events-toolbar]');
      const bar = headEl.querySelector<HTMLElement>('[data-events-filterbar]');
      const y = document.body.scrollTop;
      if (desktop) collapsed = false;
      else if (y - lastY > 4) collapsed = true;
      else if (lastY - y > 4 || y < 40) collapsed = false;
      lastY = y;
      const top = desktop ? 80 : 56 - (collapsed && bar ? bar.offsetTop : (tabs?.offsetHeight ?? 0));
      setHeadTop(top);
      setStuckBottom(top + headEl.offsetHeight);
      setHeadStuck(headEl.getBoundingClientRect().top <= top + 0.5 && y > 0);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(headEl);
    window.addEventListener('resize', measure);
    document.addEventListener('scroll', measure, true);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      document.removeEventListener('scroll', measure, true);
    };
  }, [headEl]);

  // The open event lives in the URL, so a link to an event lands with its drawer open.
  const openUid = searchParams.get('event');
  const [landedUid] = useState(() => searchParams.get('event'));
  // The linked event stays marked after its drawer closes, until you open another one.
  const [touched, setTouched] = useState(false);
  const highlightUid = openUid ?? (touched ? null : landedUid);

  const locationParam = searchParams.get('location');
  const memberCity = locationParam === 'none' ? null : (locationParam ?? MEMBER_LOCATION);
  // Review: the city tiles' picture style (2026-12-04, "let's try some alternatives for cities").
  const cityTile = toCityTileStyle(searchParams.get('cityArt'));

  const navExtras = useHeaderSearch(true);
  const going = useGoing('owner');
  const goingUids = useMemo(() => new Set(Object.keys(going)), [going]);

  // Filters live in the rail's store (a URLSearchParams mirror, as on Teams); the page reads them.
  const { params, setParam, setAllParams, clearParams } = useEventsFilterStore();

  // A link can carry filters (`?city=Lisbon`): seed the store once on landing.
  useEffect(() => {
    const seeded = new URLSearchParams();
    COUNTED_PARAMS.forEach((key) => {
      const value = searchParams.get(key);
      if (value) seeded.set(key, value);
    });
    if (seeded.toString()) setAllParams(seeded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filters: EventFilters = useMemo(
    () => ({
      going: params.get('going') === 'true',
      featured: params.get('featured') === 'true',
      mode: decodeMulti(params.get('mode')),
      access: decodeMulti(params.get('access')),
      focus: decodeMulti(params.get('focus')),
      topic: decodeMulti(params.get('topic')),
      city: decodeMulti(params.get('city')),
      host: decodeMulti(params.get('host')),
    }),
    [params],
  );
  const query = params.get('search') ?? '';
  // One city chosen (by a tile or in the rail) scopes the page to it.
  const city = filters.city.length === 1 ? filters.city[0] : null;
  const setCity = (name: string | null) => setParam('city', name ? encodeMulti([name]) : undefined);

  const [sequence, setSequence] = useState<string[]>([]);
  const [notice, setNotice] = useState<EventNotice | null>(null);

  const todayIso = today ? iso(today) : '';

  /* Following (2026-12-03). The shared PL Events mock groups events into "calendars" you follow
     (focus-area and regional). That word is taken here: Calendar is a view. And no new noun is
     needed, because the two groupings are things this page already filters by: a focus area and a
     city. So you follow those, the way the feed follows a hashtag (newsfeed: tag click = filter +
     Follow). Your follows sit behind one "Followed" pill, the personal read, first in the row.
     Mock: nothing followed yet. */
  const [followed, setFollowed] = useState<Set<string>>(() => new Set<string>());
  const [followToast, setFollowToast] = useState<string | null>(null);
  const toggleFollow = (kind: 'focus' | 'city', name: string) => {
    const key = `${kind}:${name}`;
    const next = new Set(followed);
    if (next.has(key)) next.delete(key);
    else {
      next.add(key);
      setFollowToast(name);
      setTimeout(() => setFollowToast(null), 5000);
    }
    setFollowed(next);
    // Unfollowing the last thing leaves the Following pill with nothing behind it.
    if (!next.size) setParam('following', undefined);
  };
  const followingOnly = params.get('following') === 'true';
  const inFollowed = (e: CalEvent) =>
    followed.has(`city:${e.city}`) || focusAreasOf(e.uid).some((f) => followed.has(`focus:${f}`));

  const visible = useMemo(
    () =>
      CAL_EVENTS.filter(
        (e) => matchesFilters(e, filters, goingUids) && matchesQuery(e, query) && (!followingOnly || inFollowed(e)),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filters, goingUids, query, followingOnly, followed],
  );
  const upcoming = useMemo(
    () =>
      visible
        .filter((e) => isUpcoming(e, todayIso))
        .sort((a, b) => listDay(a, todayIso).localeCompare(listDay(b, todayIso))),
    [visible, todayIso],
  );
  // Past: over before today, the most recent first (what you just missed leads).
  const pastMatching = useMemo(
    () =>
      visible
        .filter((e) => !isUpcoming(e, todayIso) && (!year || year === 'all' || e.startDate.startsWith(year)))
        .sort((a, b) => b.startDate.localeCompare(a.startDate)),
    [visible, todayIso, year],
  );
  /* Recent past (2026-12-03): Past opens on the last RECENT_PAST events, "Most recent" in the year
     pill; one press on the list's foot (or "All years") shows the rest. */
  const pastEvents = year ? pastMatching : pastMatching.slice(0, RECENT_PAST);
  // The picker lists every year that has a past event, newest first (not narrowed by filters,
  // so a year never vanishes from the menu while it is the one selected).
  const pastYears = useMemo(
    () =>
      Array.from(new Set(CAL_EVENTS.filter((e) => !isUpcoming(e, todayIso)).map((e) => e.startDate.slice(0, 4)))).sort(
        (a, b) => b.localeCompare(a),
      ),
    [todayIso],
  );
  const scoped = past ? pastEvents : upcoming;

  // Arriving from a link to one event: bring its tile / row / bar into view.
  useEffect(() => {
    if (!today || !landedUid) return;
    const id = window.setTimeout(() => {
      document
        .querySelector(`[data-event-uid="${landedUid}"]`)
        ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 300);
    return () => window.clearTimeout(id);
  }, [today, landedUid]);

  // In an embed the prototype banner is the host page's business, not the embedding site's.
  useEffect(() => {
    if (!embed) return;
    const el = document.querySelector<HTMLElement>(`.${CSS.escape(bannerStyles.banner)}`);
    if (el) el.style.display = 'none';
    return () => {
      if (el) el.style.display = '';
    };
  }, [embed]);

  if (!today) return <div className={s.mountShell} />;

  // My Submissions (2026-12-08): production's /events/mine, as a page of this prototype.
  if (searchParams.get('page') === 'mine') {
    return (
      <>
        <PrototypeNavBar hasUnreadNews={false} active isLoggedIn onSignIn={() => {}} onSignUp={() => {}} {...navExtras} />
        <PrototypeMobileNav hasUnreadNews={false} active />
        <MySubmissions backHref={pathname} submitHref={SUBMIT_HREF} />
      </>
    );
  }

  const open: OpenEvent = (uid, from, on = 'event') => {
    setDrawerOn(on);
    setSequence(from.map((e) => e.uid));
    if (uid !== landedUid) setTouched(true);
    setUrl({ event: uid });
  };
  const closeDrawer = () => setUrl({ event: null });
  const onNotice = (next: EventNotice) => {
    setNotice(next);
    setTimeout(() => setNotice(null), 6000);
  };

  const filterCount = countAppliedFilters(params);
  // "More filters" counts what the rail holds beyond the two quick rows (their pills show their own state).
  const moreFilterCount = filterCount - (params.get('focus') ? 1 : 0) - (params.get('city') ? 1 : 0);
  const allUpcoming = CAL_EVENTS.filter((e) => isUpcoming(e, todayIso));
  // The rail's options come off the events in scope, so a Past list never offers an empty facet.
  const railEvents = past ? CAL_EVENTS.filter((e) => !isUpcoming(e, todayIso)) : allUpcoming;
  const plans = CAL_EVENTS.filter((e) => goingUids.has(e.uid) && isUpcoming(e, todayIso)).sort((a, b) =>
    a.startDate.localeCompare(b.startDate),
  );
  // You went: past events you were going to, most recent first (the side pane on Past).
  const wentTo = CAL_EVENTS.filter((e) => goingUids.has(e.uid) && !isUpcoming(e, todayIso)).sort((a, b) =>
    b.startDate.localeCompare(a.startDate),
  );
  /* Who hosts (2026-12-08): teams by events hosted from a year ago on (past and coming up), the
     most frequent first. The sync's open question was whether the data shows frequent hosts; this
     is the shape the card takes if it does. */
  const yearAgo = `${Number(todayIso.slice(0, 4)) - 1}${todayIso.slice(4)}`;
  const hostCounts = new Map<string, number>();
  CAL_EVENTS.filter((e) => e.startDate >= yearAgo).forEach((e) =>
    DETAILS[e.uid].hosts.forEach((h) => hostCounts.set(h, (hostCounts.get(h) ?? 0) + 1)),
  );
  const hosts: HostSummary[] = Array.from(hostCounts, ([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 4);
  const cities = upcomingCities(todayIso);
  const citySummary = city ? cities.find((c) => c.city === city) : undefined;
  // The drawer steps through the list it was opened from; a link lands on the upcoming list.
  const drawerSequence = sequence.length ? sequence : scoped.map((e) => e.uid);

  // Near you: a plain landing only (the default List view, nothing filtered), from the member's
  // profile location. Switching to Calendar / Map is a choice of view, so the band steps aside.
  // Past has none of the discovery bands: they answer "what can I go to?".
  const plainLanding = filterCount === 0 && !followingOnly && view === 'list' && !past;
  const nearYou =
    memberCity && plainLanding
      ? allUpcoming.filter((e) => e.city === memberCity && DETAILS[e.uid].mode !== 'Virtual').slice(0, 3)
      : null;
  // No location on the profile: the same slot asks for one (2026-11-17), on the same plain landing.
  const askLocation = !memberCity && plainLanding;

  // The calendar opens on the linked event, else the chosen city's first event, else today.
  const landed = landedUid ? eventByUid(landedUid) : null;
  const anchorIso = landed?.startDate ?? (city && upcoming[0] ? listDay(upcoming[0], todayIso) : todayIso);

  // Calendar and Map lead with the view itself (Eventbrite, Airtable, Tripadvisor): Near you and
  // Browse by city / the city header are List-only, and a chosen city becomes a removable chip.
  const showTopBands = view === 'list';
  const chips = appliedChips(params);

  // The embed link: this view and every applied filter, without the page around it.
  const embedQuery = () => {
    const p = new URLSearchParams();
    if (view !== 'list') p.set('view', view);
    if (view === 'calendar') p.set('cal', calMode);
    if (monthParam) p.set('month', monthParam);
    if (past) p.set('when', 'past');
    if (year) p.set('year', year);
    COUNTED_PARAMS.forEach((key) => {
      const value = params.get(key);
      if (value) p.set(key, value);
    });
    return p;
  };
  const pageHref = () => {
    const q = embedQuery().toString();
    return `${window.location.origin}${pathname}${q ? `?${q}` : ''}`;
  };
  const embedSrc = () => {
    const p = embedQuery();
    p.set('embed', '1');
    return `${window.location.origin}${pathname}?${p.toString()}`;
  };
  const viewLabel = VIEW_OPTIONS.find((o) => o.value === view)!.label;
  const embedFilters = [
    ...(followingOnly ? ['Followed'] : []),
    ...appliedChips(params, true).map((c) => c.label),
  ];
  const embedScope = [
    view === 'calendar' ? `${calMode === 'month' ? 'Month' : 'Week'} calendar` : `${viewLabel} view`,
    ...embedFilters,
  ];
  const embedScopeLine =
    embedScope.length > 1
      ? `${embedScope.join(' · ')}`
      : `${embedScope[0]} · ${past ? 'All past events' : 'All live & upcoming events'}`;

  const drawer = (
    <EventDrawer
      eventUid={openUid}
      sequence={drawerSequence}
      onNavigate={(uid) => setUrl({ event: uid })}
      onClose={closeDrawer}
      onNotice={onNotice}
      openOn={drawerOn}
      todayIso={todayIso}
    />
  );

  /* The List view's side pane, under the calendar (see SidePlaces): You're going (You went on Past),
     Near you on a plain landing, and Who hosts. Above the list on phones and tablets, without Who
     hosts, so the list doesn't start a screen down. */
  const sideProps = {
    memberCity,
    nearEvents: !past && !city ? nearYou : null,
    askLocation: !past && !city && askLocation,
    goingEvents: past ? wentTo : plans,
    past,
    onOpen: open,
    onPickCity: setCity,
  };
  const sidePlaces = (
    <SidePlaces {...sideProps} hosts={hosts} onPickHost={(h) => setParam('host', encodeMulti([h]))} />
  );
  const sideInline = <SidePlaces {...sideProps} />;

  const viewBody =
    view === 'list' ? (
      <ListView
        events={scoped}
        past={past}
        todayIso={todayIso}
        goingUids={goingUids}
        highlightUid={highlightUid}
        onOpen={open}
        onClear={clearParams}
        moreCount={past && !year ? pastMatching.length - pastEvents.length : 0}
        onShowAll={() => setYear('all')}
        calendar={!embed}
        side={sidePlaces}
        sideInline={sideInline}
        pastCount={past ? 0 : Math.min(RECENT_PAST, pastMatching.length)}
        pastInline={pastAboveToday && !past ? pastMatching.slice(0, RECENT_PAST) : undefined}
        onPastInView={setListPast}
        pastTotal={pastMatching.length}
        onSeePast={() => {
          setUrl({ when: 'past' });
          window.scrollTo({ top: 0 });
          document.body.scrollTo({ top: 0 });
        }}
      />
    ) : view === 'map' ? (
      <EventsMap
        events={scoped}
        goingUids={goingUids}
        onOpen={open}
        highlightUid={highlightUid}
        onShowList={() => setView('list')}
      />
    ) : (
      <EventsCalendar
        key={`${anchorIso}:${city ?? ''}`}
        events={visible}
        todayIso={todayIso}
        anchorIso={anchorIso}
        mode={calMode}
        onModeChange={setCalMode}
        goingUids={goingUids}
        highlightUid={highlightUid}
        city={city}
        onOpen={open}
        initialMonth={monthParam}
        onMonthChange={(key) => setUrl({ month: key })}
        jump={calJump}
        onPeriodChange={setCalPast}
      />
    );

  if (embed) {
    return (
      <FocusPreferProvider value={filters.focus}>
        <div className={s.embed}>
          {viewBody}
          <a href={pageHref()} target="_blank" rel="noreferrer" className={clsx(s.textLink, s.embedFoot)}>
            All events on PL Directory <ArrowUpRightIcon width={14} height={14} />
          </a>
          {drawer}
        </div>
      </FocusPreferProvider>
    );
  }
  const removeChip = (chip: Chip) => {
    if (chip.value === undefined) setParam(chip.key, undefined);
    else {
      const rest = decodeMulti(params.get(chip.key)).filter((v) => v !== chip.value);
      setParam(chip.key, rest.length ? encodeMulti(rest) : undefined);
    }
  };

  // List view's own top: a city header when scoped, else nothing (2026-12-04 review: Near you and the
  // cities moved from the top to the side pane under the calendar, smaller; see SidePlaces).
  const listBands = !showTopBands ? null : city ? (
    <div className={s.listBands}>
      <CityHeader
        city={city}
        summary={past ? undefined : citySummary}
        events={scoped}
        past={past}
        onBack={() => setCity(null)}
        following={followed.has(`city:${city}`)}
        onFollow={() => toggleFollow('city', city)}
        tileStyle={cityTile}
      />
    </div>
  ) : null;

  const content = (
    <div className={clsx(s.page, headWhite && s.pageHeadWhite)}>
      <div
        className={s.container}
        style={stuckBottom === null ? undefined : ({ '--events-stuck': `${stuckBottom}px` } as CSSProperties)}
      >
        <header className={s.header}>
          <div className={s.headerText}>
            <h1 className={s.title}>Events</h1>
            <p className={s.lede}>Meetups, conferences and office hours across the Protocol Labs network.</p>
          </div>
          {/* Submit an event lives in the sticky bar at every width (2026-12-08 sync: "if you scroll you
              won't see Submit an event … keep it as one of the key actions"): the toolbar from 1024px
              up, the filter bar below that. It used to sit opposite the title on phones and scroll away. */}
          {/* My Submissions (2026-12-08): production's AllEventsHeader link, in its place, at every width. */}
          <div className={s.headerActions}>
            <Link href={`${pathname}?page=mine`} className={s.textLink}>
              My Submissions
              <ArrowBackIcon aria-hidden className={s.textLinkIcon} />
            </Link>
          </div>
        </header>

        {/* The toolbar sits right under the header (2026-11-20): the city bands below it belong to
            List view, so switching views changes only what is under the switch and the switch never
            moves under the pointer (it used to sit below the bands and jump ~490px up). */}
        <div
          ref={setHeadEl}
          className={clsx(s.stickyHead, headStuck && s.stickyHeadStuck)}
          style={{ top: headTop }}
        >
        <div className={s.toolbar} data-events-toolbar>
          <div className={s.toolbarStart}>
            {
              /* When (2026-11-25, after Luma's and Zoom's Upcoming | Past): the view switch's own
                 segmented control, each segment carrying its count, then on Past a year pill at the
                 Filters button's height (Meetup's "Any day ▾", Reddit's "Upcoming Events ▾"). It
                 replaced title-size text tabs and a dropdown in grey text, which read as two styles.
                 Same tabs in every view (2026-11-26); in Calendar they follow the month on show, and
                 the year pill stays out (the calendar's own month picker jumps years). */
              <>
                {/* Redo (2026-12-07): the When choice is the DS line tabs, sitting on the toolbar's hairline.
                   As a second grey segmented control it read as a twin of List | Calendar | Map at the
                   other end of the bar; one is *which events*, the other *how they are shown*, so they
                   no longer wear one lineage. */}
                <div className={s.scopeTabs} role="tablist" aria-label="When">
                  {[
                    /* "Live & upcoming": the tab always held events already under way; they now say
                       so with a Live pill, and the tab's name says it too. */
                    { value: false, label: 'Live & upcoming', count: upcoming.length },
                    { value: true, label: 'Past', count: pastMatching.length },
                  ].map((o) => (
                    <button
                      key={o.label}
                      type="button"
                      role="tab"
                      aria-selected={shownPast === o.value}
                      className={clsx(s.scopeBtn, shownPast === o.value && s.scopeBtnActive)}
                      onClick={() => setPast(o.value)}
                    >
                      {o.label}
                      <span className={s.scopeCount}>{o.count}</span>
                    </button>
                  ))}
                </div>
                {past && (
                  <SortDropdown
                    options={[
                      { value: 'recent', label: 'Most recent' },
                      { value: 'all', label: 'All years' },
                      ...pastYears.map((y) => ({ value: y, label: y })),
                    ]}
                    currentSort={year ?? 'recent'}
                    onSortChange={setYear}
                    className={s.yearPicker}
                  />
                )}
              </>
            }
          </div>
          <div className={s.toolbarEnd}>
            {/* The rail's door. Desktop only: phones have MobileFilterWrapper's pill below. */}
            <button
              type="button"
              className={clsx(s.filtersBtn, railOpen && s.filtersBtnOpen)}
              aria-pressed={railOpen}
              aria-controls="events-filters"
              onClick={() => setRailOpen(!railOpen)}
            >
              <SlidersIcon />
              More filters
              {moreFilterCount > 0 && <FilterCount count={moreFilterCount} />}
            </button>
            <div className={s.viewSwitch} role="tablist" aria-label="View">
              {VIEW_OPTIONS.filter((o) => !mapInMore || o.value !== 'map' || view === 'map').map(({ value: v, label }) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={view === v}
                  className={clsx(s.viewBtn, view === v && s.viewBtnActive)}
                  onClick={() => setView(v)}
                >
                  <ViewIcon view={v} />
                  {label}
                </button>
              ))}
              {mapInMore && view !== 'map' && (
                <MoreViewsMenu items={[{ label: 'Map', icon: <ViewIcon view="map" />, onPick: () => setView('map') }]} />
              )}
            </div>
            {/* One Share button with two options, copy this view's link or embed it (2026-12-04 review: "Copy
                view link isn't clear"). It replaced Copy view link and Embed. */}
            <ShareViewMenu href={pageHref} onEmbed={() => setEmbedOpen(true)} />
            <SubmitEventLink className={s.toolbarSubmit} />
          </div>
        </div>

        {/* Phones and tablets: the directory's "Filters" pill and bottom sheet (the wrapper hides
              itself at 1024px and up). Its right-hand menu is the view switch. */}
        <div className={s.mobileFilters} data-events-filterbar>
          {/* display: contents, so the bar stays sticky to the page; only its ground is overridden. */}
          <div className={s.mobileBar}>
            <MobileFilterWrapper
              filterCount={filterCount}
              currentSort={view}
              sortOptions={VIEW_OPTIONS}
              sortByLabel="View:"
              onSortChange={(v) => setView(v as View)}
              onClearFilters={clearParams}
              renderFilter={(onClose) => (
                <EventsFilterView events={railEvents} goingCount={plans.length} onClose={onClose} />
              )}
            />
          </div>
          <SubmitEventLink className={s.mobileSubmit} />
        </div>

        <FocusRow
          events={railEvents}
          selected={filters.focus}
          followingOnly={followingOnly}
          onPick={(next) => setParam('focus', next.length ? encodeMulti(next) : undefined)}
          onFollowing={(on) => setParam('following', on ? 'true' : undefined)}
        />
        <LocationRow
          events={railEvents}
          selected={filters.city}
          onPick={(next) => setParam('city', next.length ? encodeMulti(next) : undefined)}
        />
        </div>

        {chips.length > 0 && (
          <div className={clsx(s.chips, railOpen && s.chipsRailOpen)} aria-label="Applied filters">
            {chips.map((chip) => (
              <button
                key={`${chip.key}:${chip.value ?? ''}`}
                type="button"
                className={s.chip}
                onClick={() => removeChip(chip)}
                aria-label={`Remove filter ${chip.label}`}
              >
                {chip.label}
                <CloseIcon width={12} height={12} className={s.chipX} />
              </button>
            ))}
            <button type="button" className={s.clear} onClick={clearParams}>
              Clear all
            </button>
          </div>
        )}

        {embedFilters.length > 0 && (
          <ShareViewBanner scope={embedFilters.join(' · ')} href={pageHref} onEmbed={() => setEmbedOpen(true)} />
        )}

        <div className={s.layout}>
          <div className={s.main}>
            {listBands}
            {viewBody}
          </div>
          {/* The Your plans rail was removed 2026-11-17; your events are the Going filter and your profile. */}
        </div>
      </div>
    </div>
  );

  return (
    <FocusPreferProvider value={filters.focus}>
      <PrototypeNavBar hasUnreadNews={false} active isLoggedIn onSignIn={() => {}} onSignUp={() => {}} {...navExtras} />
      <PrototypeMobileNav hasUnreadNews={false} active />

      {/* Review band (event-drawer-redesign's): the member's profile location, set or not. */}
      <div className={feed.reviewBand}>
        <div className={feed.reviewRow}>
          <div className={v0.switchBar}>
            <span className={v0.switchLabel}>Location</span>
            <div className={clsx(v0.switch, home.reviewSwitch)} role="tablist" aria-label="Location">
              {[
                { value: 'set', label: `Set (${MEMBER_LOCATION})` },
                { value: 'none', label: 'Not set' },
              ].map((o) => {
                const active = (o.value === 'none') === !memberCity;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={clsx(v0.switchBtn, active && v0.switchBtnActive)}
                    onClick={() => setUrl({ location: o.value === 'none' ? 'none' : null })}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
            <span className={clsx(v0.switchNote, feed.reviewNote)}>
              {memberCity
                ? `Near you shows the next events in ${memberCity}.`
                : 'No location on the profile: the Near you slot asks for one.'}
            </span>
            {/* 2026-12-08 sync: "hide the map view under More", to compare with Map in the switch. */}
            <span className={v0.switchLabel}>Map</span>
            <div className={clsx(v0.switch, home.reviewSwitch)} role="tablist" aria-label="Map placement">
              {[
                { value: 'switch', label: 'In the switch' },
                { value: 'more', label: 'Under More' },
              ].map((o) => {
                const active = (o.value === 'more') === mapInMore;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={clsx(v0.switchBtn, active && v0.switchBtnActive)}
                    onClick={() => setUrl({ mapDoor: o.value === 'more' ? 'more' : null })}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
            {/* 2026-12-08: the bar opens the Past tab, or the recent past above today (the mock). */}
            <span className={v0.switchLabel}>Past</span>
            <div className={clsx(v0.switch, home.reviewSwitch)} role="tablist" aria-label="Where past events open">
              {[
                { value: 'inline', label: 'Above today' },
                { value: 'tab', label: 'Past tab' },
              ].map((o) => {
                const active = (o.value === 'inline') === pastAboveToday;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={clsx(v0.switchBtn, active && v0.switchBtnActive)}
                    onClick={() => setUrl({ pastDoor: o.value === 'tab' ? 'tab' : null })}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
            {/* 2026-12-08, "a state where header is white on top": the page's grey, or a white head
                (title, toolbar, pill rows) over the grey list, as the R&D mock draws it. */}
            <span className={v0.switchLabel}>Header</span>
            <div className={clsx(v0.switch, home.reviewSwitch)} role="tablist" aria-label="Header ground">
              {[
                { value: 'grey', label: 'Grey' },
                { value: 'white', label: 'White' },
              ].map((o) => {
                const active = (o.value === 'white') === headWhite;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={clsx(v0.switchBtn, active && v0.switchBtnActive)}
                    onClick={() => setUrl({ head: o.value === 'white' ? 'white' : null })}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
            <span className={v0.switchLabel}>City tiles</span>
            <div className={clsx(v0.switch, home.reviewSwitch)} role="tablist" aria-label="City tiles">
              {CITY_TILE_STYLES.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="tab"
                  aria-selected={cityTile === o.value}
                  className={clsx(v0.switchBtn, cityTile === o.value && v0.switchBtnActive)}
                  onClick={() => setUrl({ cityArt: o.value === 'gradient' ? null : o.value })}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* The directory's page frame. The rail is empty (so the frame hides it) until opened. */}
      <main className={s.shell}>
        <DashboardPagesLayout
          filters={
            railOpen ? (
              <div id="events-filters" className={s.railWrap}>
                <EventsFilterView events={railEvents} goingCount={plans.length} onHide={() => setRailOpen(false)} />
              </div>
            ) : null
          }
          content={content}
        />
      </main>

      {drawer}

      {embedOpen && (
        <EmbedModal
          isOpen
          onClose={() => setEmbedOpen(false)}
          src={embedSrc()}
          scope={embedScopeLine}
          filterLabels={embedFilters}
        />
      )}

      {followToast && !notice && (
        <FollowToast>
          You&apos;re following <strong>{followToast}</strong>. Its events show under Followed.
        </FollowToast>
      )}

      {notice && (
        <FollowToast>
          {notice.onProfile ? (
            <>
              <strong>{notice.eventName}</strong> is on your profile.{' '}
              <Link href="/prototypes/member-events-going" className={going_s.toastLink}>
                View profile
              </Link>
            </>
          ) : (
            <>
              You&apos;re going to <strong>{notice.eventName}</strong>.
            </>
          )}
        </FollowToast>
      )}
    </FocusPreferProvider>
  );
}

/* ---------- Applied-filter chips ---------- */

interface Chip {
  key: string;
  /** The single value a chip removes from a multi-value filter; undefined removes the whole param. */
  value?: string;
  label: string;
}

/** Every applied filter as a chip, except the two quick rows' (focus area, location), whose pills
    already show what is picked; `withQuick` includes them (the embed's scope line). */
function appliedChips(params: URLSearchParams, withQuick = false): Chip[] {
  const chips: Chip[] = [];
  const search = params.get('search');
  if (search) chips.push({ key: 'search', label: `“${search}”` });
  if (params.get('going') === 'true') chips.push({ key: 'going', label: "Events I'm going to" });
  if (params.get('featured') === 'true') chips.push({ key: 'featured', label: 'Featured' });
  FACETS.forEach(({ key }) => {
    // Focus areas (2026-12-03) and cities (2026-12-08) show as their pill rows' own selection.
    if ((key === 'focus' || key === 'city') && !withQuick) return;
    decodeMulti(params.get(key)).forEach((value) => chips.push({ key, value, label: value }));
  });
  return chips;
}

/* ---------- Cities ---------- */

/** What a city click turns the top of the page into: where you are, and the way back. */
function CityHeader({
  city,
  summary,
  events,
  past = false,
  onBack,
  following,
  onFollow,
  tileStyle,
}: {
  tileStyle: CityTileStyle;
  city: string;
  summary?: CitySummary;
  events: CalEvent[];
  past?: boolean;
  onBack: () => void;
  /** A city is the regional half of the mock's "calendars": followed from its own header. */
  following: boolean;
  onFollow: () => void;
}) {
  const zone = summary?.zone ?? (events[0] ? zoneOf(DETAILS[events[0].uid]) : '');
  // Past runs newest first, so the span reads from the other end.
  const first = events.reduce((m, e) => (e.startDate < m ? e.startDate : m), events[0]?.startDate ?? '');
  const last = events.reduce((m, e) => (e.endDate > m ? e.endDate : m), first);
  return (
    <section className={s.cityHeader} aria-labelledby="city-title">
      <button type="button" className={s.back} onClick={onBack}>
        <ArrowBackIcon width={16} height={16} />
        All cities
      </button>
      <div className={s.cityHeaderRow}>
        <span className={clsx(s.cityThumb, s.cityThumbLarge)} aria-hidden>
          <CityTile city={city} size={64} variant={tileStyle} nextDate={summary?.startDate ?? first} />
        </span>
        <div>
          <h2 id="city-title" className={s.cityHeaderTitle}>
            {city}
          </h2>
          <p className={s.cityHeaderMeta}>
            {events.length} {past ? 'past' : 'live & upcoming'} {events.length === 1 ? 'event' : 'events'}
            {first && ` · ${spanLabel(first, last)}`}
            {zone && ` · Times in ${city} time (${zone})`}
          </p>
        </div>
        <div className={s.cityHeaderFollow}>
          <FollowButton following={following} onClick={onFollow} name={city} size="s" secondary bell />
        </div>
      </div>
    </section>
  );
}

/* ---------- Event tile (Near you) ---------- */

/** "Thu, Nov 19 · 6:00 PM"; a multi-day event reads its span ("Tue, Dec 1 – 5"). */
/**
 * "Submit an event" (2026-12-04 review: "will be hard to see and also doesn't stick on scroll"): the
 * page's one primary act, so the filled primary Button (it was a bordered neutral one in the header).
 * From 1024px up it sits at the end of the sticky toolbar, so it stays on screen while the list
 * scrolls; on phones and tablets it stays opposite the title. The DS Button's classes on the link
 * itself (a <button> inside an <a> is two controls), with Submit a Deal's bare plus.
 */
function SubmitEventLink({ className }: { className?: string }) {
  return (
    <a
      href={SUBMIT_HREF}
      target="_blank"
      rel="noreferrer"
      className={clsx(btn.root, btn.small, btn.fill, btn.primary, s.btn, className)}
    >
      <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden>
        <path d="M9 3.75V14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M3.75 9H14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      Submit an event
    </a>
  );
}

/** Where, with the mode folded in: "Online" (globe, no platform name) or "Hybrid · venue, city" (2026-11-18). */
function placeText(event: CalEvent, venue: string) {
  const mode = DETAILS[event.uid].mode;
  if (mode === 'Virtual') return 'Online';
  return mode === 'Hybrid' ? `Hybrid · ${venue}, ${event.city}` : `${venue}, ${event.city}`;
}

/**
 * Going badge or facepile + count, then how you get in when it isn't the usual free RSVP.
 * 2026-11-17: the mode and access Badges are gone. Mode moved into the place line; access is
 * a glyph + word in the meta ink (Eventbrite's "Free", Luma's "Approval required"), because a
 * grey chip read as a tag, the same lineage as the topic tags.
 */
function EventFoot({
  event,
  going,
  past = false,
  onOpenPeople,
}: {
  event: CalEvent;
  going: boolean;
  /** Past (2026-11-25): "N went", your mark reads "Went", and how you got in no longer matters. */
  past?: boolean;
  /** Facepile + "N going" open the drawer on who's going (2026-11-20, Luma's "N Going"). */
  onOpenPeople: () => void;
}) {
  const detail = DETAILS[event.uid];
  const seed = (event.attendeeCount * 3) % 40;
  // The card is itself a button, so this is a role="button" span rather than a nested <button>.
  const press = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    e.preventDefault();
    onOpenPeople();
  };
  return (
    <span className={s.cardFoot}>
      {going && <GoingTag label={past ? 'Went' : undefined} />}
      <span
        role="button"
        tabIndex={0}
        className={s.goingLink}
        aria-label={`${past ? 'See who went' : "See who's going"}: ${event.attendeeCount} people`}
        onClick={press}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') press(e);
        }}
      >
        <span className={s.facepile} aria-hidden>
          {ATTENDEES.slice(seed, seed + 3).map((a) => (
            <img key={a.uid} src={getDefaultAvatar(a.name)} alt="" width={20} height={20} />
          ))}
        </span>
        <span className={s.cardCount}>
          {event.attendeeCount} {past ? 'went' : 'going'}
        </span>
      </span>
      {!past && detail.access !== 'FREE w/ RSVP' && (
        <span className={s.cardAccess}>
          <span aria-hidden>·</span>
          <AccessIcon access={detail.access} size={14} />
          {ACCESS_FACT[detail.access].main}
        </span>
      )}
    </span>
  );
}

function Empty({ past, onClear }: { past: boolean; onClear: () => void }) {
  return (
    <div className={s.empty}>
      <p className={s.emptyTitle}>{past ? 'No past events match' : 'No live or upcoming events match'}</p>
      <p className={s.emptyText}>
        {past
          ? 'Try another search or filter, or see every past event.'
          : 'Try another search or filter, or see everything coming up.'}
      </p>
      <Button style="border" variant="neutral" size="s" onClick={onClear}>
        Show all events
      </Button>
    </div>
  );
}

/* ---------- List ---------- */

/** "Today · Dec 8" (the R&D mock): a brand rule across the list where the past ends. */
function TodayRule({ todayIso, onHidePast }: { todayIso: string; onHidePast?: () => void }) {
  const date = new Date(`${todayIso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return (
    <div className={s.todayRule}>
      <span role="separator" aria-label={`Today, ${date}`}>
        Today · {date}
      </span>
      {/* With the past open above, the rule carries the way to close it. */}
      {onHidePast && (
        <button type="button" className={s.todayHide} onClick={onHidePast}>
          Hide past events
        </button>
      )}
    </div>
  );
}

function ListView({
  events,
  past = false,
  todayIso,
  goingUids,
  highlightUid,
  onOpen,
  onClear,
  moreCount = 0,
  onShowAll,
  calendar = true,
  side,
  sideInline,
  pastCount = 0,
  pastTotal = 0,
  onSeePast,
  pastInline,
  onPastInView,
}: {
  events: CalEvent[];
  /** Past: newest first, each event under its first day (nothing is "under way"). */
  past?: boolean;
  todayIso: string;
  goingUids: Set<string>;
  highlightUid: string | null;
  onOpen: OpenEvent;
  onClear: () => void;
  /** Past opens on the latest ten: how many more there are, and the press that shows them. */
  moreCount?: number;
  onShowAll?: () => void;
  /** The side calendar (desktop); off in an embed. */
  calendar?: boolean;
  /** Under the side calendar: You're going, Near you, Who hosts (SidePlaces). */
  side?: ReactNode;
  /** The same pane, above the list where there is no side column. */
  sideInline?: ReactNode;
  /** Live & upcoming: how many events the Past tab opens on (its most recent), for the bar's label. */
  pastCount?: number;
  /** Every past event that matches, so the label only says "most recent" when there are more. */
  pastTotal?: number;
  onSeePast?: () => void;
  /** Review `?pastDoor=inline`: the recent past (newest first) the bar unfolds above today. */
  pastInline?: CalEvent[];
  /** Reports whether the open past is what the top of the list shows (the tabs follow it). */
  onPastInView?: (inPast: boolean) => void;
}) {
  const [showPast, setShowPast] = useState(false);
  /* Opening the past lands the Today rule mid-screen (2026-12-08, "live events should still be
     partly available below in the middle of the viewport"): the newest past just above, what's
     coming just below, so opening the past never loses your place in the live list. */
  const todayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (showPast) todayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [showPast]);
  /* Closing from the Today rule (2026-12-08 review: the bar's "Hide past events" had scrolled out of
     view, so the only way back was scrolling up). The past above folds away and the live list holds
     its place on screen: its top is read before the fold and the scroll corrected after it. */
  const liveRef = useRef<HTMLDivElement>(null);
  const liveAnchor = useRef<number | null>(null);
  const hidePastInPlace = () => {
    liveAnchor.current = liveRef.current?.getBoundingClientRect().top ?? null;
    setShowPast(false);
  };
  /* Past in view: the Today rule sits below the sticky head's resting bottom, so past events are
     what the top of the list shows. Checked on every scroll and whenever the past opens or closes. */
  useEffect(() => {
    if (!onPastInView) return;
    const check = () => {
      const rule = todayRef.current;
      if (!showPast || !rule) return onPastInView(false);
      const headBottom = parseFloat(getComputedStyle(rule).getPropertyValue('--events-stuck')) || 141;
      onPastInView(rule.getBoundingClientRect().top > headBottom);
    };
    check();
    document.addEventListener('scroll', check, true);
    return () => {
      document.removeEventListener('scroll', check, true);
      onPastInView(false);
    };
  }, [showPast, onPastInView]);
  useLayoutEffect(() => {
    if (showPast || liveAnchor.current === null || !liveRef.current) return;
    const drift = liveRef.current.getBoundingClientRect().top - liveAnchor.current;
    document.body.scrollTop += drift;
    document.documentElement.scrollTop += drift;
    liveAnchor.current = null;
  }, [showPast]);
  const groupByDay = (list: CalEvent[], byStart: boolean) =>
    list.reduce<{ day: string; events: CalEvent[] }[]>((acc, e) => {
      const day = byStart ? e.startDate : listDay(e, todayIso);
      const last = acc[acc.length - 1];
      if (last?.day === day) last.events.push(e);
      else acc.push({ day, events: [e] });
      return acc;
    }, []);
  const days = groupByDay(events, past);
  const dayKeys = days.map((d) => d.day).join(',');

  /* The day at the top of the list, so the side calendar can mark where you are. The body
     scrolls in portal-v2, not the window, so the listener captures every scroll. */
  const [activeDay, setActiveDay] = useState<string | null>(null);
  useEffect(() => {
    if (!calendar) return;
    const onScroll = () => {
      const els = Array.from(document.querySelectorAll<HTMLElement>('[data-list-day]'));
      if (!els.length) return;
      // Under the nav (80) and the sticky toolbar (~77): the first day whose bottom is still below that.
      // Under the sticky head: its measured resting bottom, plus a little air.
      const headBottom = parseFloat(getComputedStyle(els[0]).getPropertyValue('--events-stuck')) || 157;
      const current = els.find((el) => el.getBoundingClientRect().bottom > headBottom + 24) ?? els[els.length - 1];
      setActiveDay(current.dataset.listDay ?? null);
    };
    onScroll();
    document.addEventListener('scroll', onScroll, true);
    return () => document.removeEventListener('scroll', onScroll, true);
  }, [calendar, dayKeys]);

  if (!events.length) return <Empty past={past} onClear={onClear} />;

  const goTo = (day: string) =>
    document.querySelector(`[data-list-day="${day}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  /** The dated timeline. On Past every event is greyed (2026-12-08: "all past events should be
      grayed out"): it is a record you look back at, not something you can still go to. */
  const timeline = (groups: typeof days, list: CalEvent[], isPast: boolean) => (
    <ol className={clsx(s.timeline, isPast && s.timelineEnded)}>
      {groups.map(({ day, events: dayEvents }) => {
        const heading = dayHeading(day, todayIso);
        // Past spans years: a date outside this year carries its year ("Nov 12, 2025").
        const label =
          isPast && day.slice(0, 4) !== todayIso.slice(0, 4) ? `${heading.label}, ${day.slice(0, 4)}` : heading.label;
        const { weekday } = heading;
        return (
          <li key={day} className={s.day} data-list-day={day}>
            {/* Luma's date column: the day over its weekday, held in view while its events scroll. */}
            <h3 className={s.dayHeading}>
              {label}
              <span className={s.dayWeekday}>{weekday}</span>
            </h3>
            <ul className={s.dayEvents}>
              {dayEvents.map((e) => (
                <li key={e.uid}>
                  <EventCard
                    event={e}
                    day={day}
                    going={goingUids.has(e.uid)}
                    past={isPast}
                    ended={isPast}
                    highlighted={e.uid === highlightUid}
                    onOpen={() => onOpen(e.uid, list)}
                    onOpenPeople={() => onOpen(e.uid, list, 'attendees')}
                  />
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );

  return (
    <div className={clsx(s.listGrid, calendar && s.listGridWithCal)}>
      <div className={s.listCol}>
        {/* Below 1200px there is no side column, so the pane sits above the list instead (2026-12-04:
            "I didn't test it on mobile so that should be factored in"). */}
        {calendar && sideInline && <div className={s.sideInline}>{sideInline}</div>}
        {/* The door to the past, ABOVE the live list (2026-12-08, the R&D mock's dashed bar). One
            past, one place: the press IS the Past tab, which opens on exactly these most recent
            events (greyed) with "Show all N past events" at its foot. So no "Full archive" button
            (the Past tab is the archive) and no second, inline copy of the past on this tab. */}
        {pastCount > 0 && onSeePast && (
          <div className={s.pastBar}>
            <button
              type="button"
              className={s.pastToggle}
              aria-expanded={pastInline ? showPast : undefined}
              onClick={pastInline ? () => setShowPast((v) => !v) : onSeePast}
            >
              {pastInline && showPast
                ? 'Hide past events'
                : pastTotal > pastCount
                  ? `Show the ${pastCount} most recent past events`
                  : `Show ${pastCount === 1 ? 'the past event' : `the ${pastCount} past events`}`}
            </button>
          </div>
        )}
        {/* Review "Past: Above today" (`?pastDoor=inline`, the R&D mock as drawn): the recent past
            unfolds here, oldest first so time runs down into the Today rule, then what's coming. */}
        {pastInline && showPast && (
          <>
            {timeline(groupByDay([...pastInline].reverse(), true), pastInline, true)}
            <div ref={todayRef}>
              <TodayRule todayIso={todayIso} onHidePast={hidePastInPlace} />
            </div>
          </>
        )}
        {/* On the Past tab the same rule heads the list: it runs back from today. */}
        {past && <TodayRule todayIso={todayIso} />}
        <div ref={liveRef} data-live-start style={{ scrollMarginTop: 'calc(var(--events-stuck, 141px) + 16px)' }}>
          {timeline(days, events, past)}
        </div>
        {moreCount > 0 && onShowAll && (
          <div className={s.listMore}>
            <Button style="border" variant="neutral" size="s" onClick={onShowAll}>
              Show all {events.length + moreCount} past events
            </Button>
          </div>
        )}
      </div>
      {calendar && (
        <aside className={s.miniCalWrap} aria-label="Jump to a date">
          <MiniCalendar
            eventDays={days.map((d) => d.day)}
            todayIso={todayIso}
            activeDay={activeDay ?? days[0].day}
            onPick={goTo}
          />
          {side}
        </aside>
      )}
    </div>
  );
}

/* ---------- Side calendar (List view, desktop) ----------
   2026-12-03, "use the side space to show a calendar on the list view and use it to navigate":
   the column right of the timeline (the 5th "Browse by city" column, which the cards already stop
   short of) holds a small month, sticky under the toolbar (Luma's calendar page). Days with events
   carry a dot and are presses that scroll the list there; the day at the top of the list is marked,
   and the month follows it as you scroll. The arrows browse months without moving the list. */

const MINI_WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function MiniCalendar({
  eventDays,
  todayIso,
  activeDay,
  onPick,
}: {
  eventDays: string[];
  todayIso: string;
  activeDay: string;
  onPick: (day: string) => void;
}) {
  const [month, setMonth] = useState(activeDay.slice(0, 7));
  // The month follows the list as it scrolls (adjusted during render, not in an effect).
  const [followedDay, setFollowedDay] = useState(activeDay);
  if (followedDay !== activeDay) {
    setFollowedDay(activeDay);
    setMonth(activeDay.slice(0, 7));
  }

  const has = new Set(eventDays);
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const lead = (first.getDay() + 6) % 7; // Monday first, as the Calendar view's grid
  const count = new Date(y, m, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
  ];
  const step = (n: number) => {
    const d = new Date(y, m - 1 + n, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };
  const inMonth = eventDays.filter((d) => d.startsWith(month)).length;

  return (
    <div className={s.miniCal}>
      <div className={s.miniCalHead}>
        <span className={s.miniCalTitle}>{first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
        <span className={s.miniCalSteps}>
          <button type="button" className={s.miniCalStep} onClick={() => step(-1)} aria-label="Previous month">
            <ChevronGlyph dir="left" />
          </button>
          <button type="button" className={s.miniCalStep} onClick={() => step(1)} aria-label="Next month">
            <ChevronGlyph dir="right" />
          </button>
        </span>
      </div>
      <div className={s.miniCalGrid} role="grid">
        {MINI_WEEKDAYS.map((w, i) => (
          <span key={i} className={s.miniCalWeekday} aria-hidden>
            {w}
          </span>
        ))}
        {cells.map((day, i) =>
          !day ? (
            <span key={`pad-${i}`} />
          ) : has.has(day) ? (
            <button
              key={day}
              type="button"
              className={clsx(
                s.miniCalDay,
                s.miniCalDayEvents,
                day === todayIso && s.miniCalToday,
                day === activeDay && s.miniCalActive,
              )}
              aria-current={day === activeDay ? 'date' : undefined}
              aria-label={at(day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              onClick={() => onPick(day)}
            >
              {Number(day.slice(8))}
            </button>
          ) : (
            <span key={day} className={clsx(s.miniCalDay, day === todayIso && s.miniCalToday)}>
              {Number(day.slice(8))}
            </span>
          ),
        )}
      </div>
      <p className={s.miniCalFoot}>
        {inMonth ? `${inMonth} ${inMonth === 1 ? 'day' : 'days'} with events this month` : 'No events this month'}
      </p>
    </div>
  );
}

function ChevronGlyph({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d={dir === 'left' ? 'M10 3.5 5.5 8l4.5 4.5' : 'M6 3.5 10.5 8 6 12.5'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ---------- Focus areas, up top ----------
   2026-12-03, "the filter design isn't clear for people to pick between focus areas": the rail
   was closed by default, and its Focus Areas list mixed formats with topics. The five focus areas
   are now a pill row under the toolbar in every view (so it never moves when the view changes),
   Home's news pills (TeamNews .cat) sized to this page. A pill and the rail's Focus area checkbox
   are one selection, like a city tile and the City filter. "Following" leads the row as the
   personal read (the feed's For You slot); with exactly one area picked, Follow sits at the end.
   The pill is "Followed", not "Following": the Follow button's own pressed state says Following,
   and two controls with one word in one row read as one control (2026-12-03). */

function FocusRow({
  events,
  selected,
  followingOnly,
  onPick,
  onFollowing,
}: {
  /** Counts are over the events in scope (upcoming or past), before any filter. */
  events: CalEvent[];
  selected: string[];
  followingOnly: boolean;
  onPick: (next: string[]) => void;
  onFollowing: (on: boolean) => void;
}) {
  const areas = FOCUS_AREAS.map((name) => ({
    name,
    count: events.filter((e) => focusAreasOf(e.uid).includes(name)).length,
  })).filter((a) => a.count > 0);
  const all = !selected.length && !followingOnly;

  return (
    <div className={s.focusRow} role="group" aria-label="Focus area">
      {/* No Followed pill (2026-12-04, "remove followed"). */}
      <button
        type="button"
        aria-pressed={all}
        className={clsx(news.cat, s.focusPill, all && news.catActive)}
        onClick={() => {
          onPick([]);
          onFollowing(false);
        }}
      >
        All focus areas
      </button>
      {areas.map(({ name, count }) => {
        const on = selected.includes(name);
        return (
          <button
            key={name}
            type="button"
            aria-pressed={on}
            className={clsx(news.cat, s.focusPill, on && news.catActive)}
            onClick={() => onPick(on ? selected.filter((v) => v !== name) : [...selected, name])}
          >
            {/* The key to the colour coding on every view (2026-12-04). */}
            <span className={s.focusDot} style={{ background: FOCUS_COLORS[name] }} aria-hidden />
            {name}
            <span className={s.focusCount}>{count}</span>
          </button>
        );
      })}
      {/* No Follow here (2026-12-04, "remove Follow"): a city is still followed from its header. */}
    </div>
  );
}

/* ---------- Location, up top (2026-12-08) ----------
   From the R&D mock's location strip ("clean and very quick and doesn't take too much space on the
   top"): the second quick filter, under focus areas, the same pills. Cities with events in scope,
   the busiest first; the first six show and "+N cities" opens the rest in place (Browse by city's
   old "All N cities"). Online events have no city, so they are under the rail's Mode. A pill and the
   rail's City checkbox are one selection; exactly one city scopes the List view to its header. */

const LOCATION_PILLS = 6;

function LocationRow({
  events,
  selected,
  onPick,
}: {
  events: CalEvent[];
  selected: string[];
  onPick: (next: string[]) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const counts = new Map<string, number>();
  events
    .filter((e) => DETAILS[e.uid].mode !== 'Virtual')
    .forEach((e) => counts.set(e.city, (counts.get(e.city) ?? 0) + 1));
  const cities = Array.from(counts, ([name, count]) => ({ name, count })).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );
  // A picked city never hides behind "+N": it stays among the shown ones.
  const shown = expanded
    ? cities
    : [
        ...cities.slice(0, LOCATION_PILLS),
        ...cities.slice(LOCATION_PILLS).filter((c) => selected.includes(c.name)),
      ];
  const hidden = cities.length - shown.length;
  const all = !selected.length;

  return (
    <div className={clsx(s.focusRow, s.locationRow)} role="group" aria-label="Location">
      <button
        type="button"
        aria-pressed={all}
        className={clsx(news.cat, s.focusPill, all && news.catActive)}
        onClick={() => onPick([])}
      >
        <PinIcon />
        All locations
      </button>
      {shown.map(({ name, count }) => {
        const on = selected.includes(name);
        return (
          <button
            key={name}
            type="button"
            aria-pressed={on}
            className={clsx(news.cat, s.focusPill, on && news.catActive)}
            onClick={() => onPick(on ? selected.filter((v) => v !== name) : [...selected, name])}
          >
            {name}
            <span className={s.focusCount}>{count}</span>
          </button>
        );
      })}
      {hidden > 0 && (
        <button type="button" className={s.locationMore} onClick={() => setExpanded(true)}>
          +{hidden} {hidden === 1 ? 'city' : 'cities'}
        </button>
      )}
    </div>
  );
}

function EventCard({
  event,
  day,
  going,
  past = false,
  ended = false,
  highlighted,
  onOpen,
  onOpenPeople,
}: {
  event: CalEvent;
  day: string;
  going: boolean;
  past?: boolean;
  /** Under Live & upcoming (2026-12-08): greyed, so the past reads as past at a glance. */
  ended?: boolean;
  highlighted: boolean;
  onOpen: () => void;
  onOpenPeople: () => void;
}) {
  const detail = DETAILS[event.uid];
  const { venue } = venueOf(detail);
  const span = dayOfSpan(event, day);
  const zone = zoneOf(detail);
  const when = [[startTime(detail), zone].filter(Boolean).join(' '), span].filter(Boolean).join(' · ');
  const online = detail.mode === 'Virtual';
  const palette = useFocusPalette(event.uid);

  return (
    <button
      type="button"
      data-event-uid={event.uid}
      className={clsx(s.card, ended && s.cardEnded, highlighted && s.highlight)}
      onClick={onOpen}
    >
      <span className={s.cardBody}>
        <span className={s.cardWhen}>
          {!past && isLive(event, new Date()) && <LivePill />}
          {when}
        </span>
        <span className={s.cardTitle}>{event.name}</span>
        <FocusTags uid={event.uid} className={s.cardTags} />
        <span className={s.cardMeta}>
          <span className={s.hostFaces} aria-hidden>
            {detail.hosts.slice(0, 2).map((h) => (
              <img key={h} src={hostLogo(h)} alt="" width={16} height={16} className={clsx(hasRealLogo(h) && s.hostOnDark)} />
            ))}
          </span>
          By {detail.hosts.join(' & ')}
        </span>
        <span className={s.cardMeta}>
          {online ? <GlobeIcon width={14} height={14} className={s.pin} /> : <PinIcon />}
          {placeText(event, venue)}
        </span>
        <EventFoot event={event} going={going} past={past} onOpenPeople={onOpenPeople} />
      </span>
      <EventImage uid={event.uid} className={s.thumb} palette={palette} />
    </button>
  );
}

/* ---------- Small parts ---------- */

/** "Live" at the head of the when line: the AI Apps deploy status pill, verbatim (green tint). */
function LivePill() {
  return <span className={clsx(logs.status, logs.statusLive, s.livePill)}>Live</span>;
}

function PinIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden className={s.pin}>
      <path
        d="M8 14s4.5-4.1 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 9.9 8 14 8 14Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="6.5" r="1.5" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

/**
 * The view switch's glyphs (2026-11-18): drawn at the Filters mark's size and weight (16px, 1.5px
 * stroke) so the toolbar's icons read as one set; the DS CalendarIcon is a filled, heavier glyph.
 */
function ViewIcon({ view }: { view: View }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className={s.viewIcon}>
      <g
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      >
        {view === 'list' && (
          <>
            <path d="M6 4h7.5M6 8h7.5M6 12h7.5" />
            <path d="M2.75 4h.01M2.75 8h.01M2.75 12h.01" strokeWidth="2" />
          </>
        )}
        {view === 'calendar' && (
          <>
            <rect x="2" y="3" width="12" height="11" rx="2" />
            <path d="M2 6.75h12M5.5 1.75v2.5M10.5 1.75v2.5" />
          </>
        )}
        {view === 'map' && (
          <>
            <path d="M2 4.25l4-1.5 4 1.5 4-1.5v9l-4 1.5-4-1.5-4 1.5z" />
            <path d="M6 2.75v9M10 4.25v9" />
          </>
        )}
      </g>
    </svg>
  );
}

/** A stroked sliders mark for the Filters door (1.5px, as the navbar's glyphs). */
function SlidersIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" vectorEffect="non-scaling-stroke">
        <path d="M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6" />
        <circle cx="10" cy="4.5" r="1.5" />
        <circle cx="6" cy="11.5" r="1.5" />
      </g>
    </svg>
  );
}
