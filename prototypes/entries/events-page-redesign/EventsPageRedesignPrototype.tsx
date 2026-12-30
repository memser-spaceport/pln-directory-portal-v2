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
 *   4. Views: List (default) · Schedule (was Calendar until 2026-12-14) · Map. Tiles was dropped 2026-11-18.
 *   5. Schedule has two modes, Month (the events app's grid) and Week (LabWeek board).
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
 *  17. My Submissions (`?page=mine`): production's /events/mine, transcribed; door in the Submissions menu.
 *  20. Event contributors page (`?page=contributors`, `&tab=teams`, 2026-12-14): People | Teams cards
 *      after the R&D mock's People view, with the directory's left filter rail. The section under the
 *      list is two tiles (People, Teams) into it (the logo and face walls are gone, 2026-12-14 standup).
 *  19. Calendars (`?page=calendars`, old `?page=follow`; 2026-12-14 standup). The Calendar view is now
 *      Schedule (`?view=schedule`, `?view=calendar` still works), so what you follow is a calendar:
 *      Your calendars (always shown, Create a calendar), Curated (admins' calendars, `?viewer=admin`
 *      adds New calendar), Focus areas (each with its definition), Cities. BrowseFollows.tsx.
 *  21. Create a calendar (CreateCalendarModal.tsx): name, description, focus areas, cities, hosts
 *      (topics if picked), visibility Private (default) / Members / Anyone with the link. No hand-picked
 *      events. Doors: the Calendars page, the side pane's Your calendars card, Save as calendar on a
 *      combined view's header and beside the chips' Clear all.
 *  22. A calendar's own page (`?page=area&focus=Neurotech`, `?page=calendar&id=desci`): global nav, a
 *      cover, title, description, Follow, Share, then Live & upcoming | Past and the list. No rail,
 *      pill rows, side pane or contributors (R&D: route people to one area and "see nothing else").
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
 *   DS: Button, Badge; icons; events-shared/memberAvatar facepile (one-slate DiceBear); FilterCount (the rail's own badge).
 *   Nav: PrototypeNavBar / PrototypeMobileNav; FollowToast for the "you're going" toast.
 *
 * Replaces on /events/all: the "Event Calendar" header with two ShadowButtons over an iframe
 * of the events app. Everything here is mocked.
 */

import clsx from 'clsx';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { createPortal } from 'react-dom';

import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import btn from '@/components/common/Button/Button.module.scss';
import { getSubmitEventUrl } from '@/utils/irl-submit-url';
import { MobileFilterWrapper } from '@/components/common/filters/MobileFilterWrapper';
import { ConfirmDialog } from '@/components/core/ConfirmDialog';
import DashboardPagesLayout from '@/components/core/dashboard-pages-layout/DashboardPagesLayout';
import FilterCount from '@/components/ui/filter-count';
import { SortDropdown } from '@/components/common/filters/SortDropdown';
import sortMenu from '@/components/common/filters/SortDropdown/SortDropdown.module.scss';
import { Menu } from '@base-ui-components/react/menu';
// The product's "Live" status pill (AI Apps deploy logs), reused for events under way.
import logs from '@/components/page/ai-apps/AiAppsPage/components/DeploymentLogsModal/DeploymentLogsModal.module.scss';
import { ArrowBackIcon, ArrowUpRightIcon, CheckIcon, CloseIcon, GlobeIcon, LockIcon, SearchIcon } from '@/components/icons';
import searchField from '@/components/page/members/MembersFilter/FilterSearch/FilterSearch.module.scss';
import { memberAvatar } from '../events-shared/memberAvatar';
import { resolveHost } from '../event-drawer-redesign/hostDirectory';

import { useHeaderSearch } from '../home-ai-ask/useHeaderSearch';
import { FollowToast } from '../follow-shared/FollowToast';
import { FollowButton } from '../follow-shared/FollowButton';
import { Tooltip } from '@/components/core/tooltip/tooltip';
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
import { CoverArt } from '../events-shared/CoverArt';
import { GoingTag } from '../events-shared/GoingTag';
import { startTime, venueOf } from '../event-drawer-redesign/format';

import {
  CAL_EVENTS,
  DETAILS,
  FACETS,
  FOCUS_AREAS,
  FOCUS_COLORS,
  FOCUS_PALETTES,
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
import { SubmissionsMenu } from './SubmissionsMenu';
import { MoreViewsMenu } from './MoreViewsMenu';
import { MySubmissions } from './MySubmissions';
import { BrowseFollows } from './BrowseFollows';
import {
  CURATED_SEED,
  FOCUS_DESCRIPTIONS,
  MINE_SEED,
  NO_FILTERS,
  filtersSummary,
  hasAnyFilter,
  inCalendar,
  slugify,
  visibilityLabel,
  type Calendar,
  type CalendarFilters,
} from './calendars';
import { CreateCalendarModal, type CalendarDraft } from './CreateCalendarModal';
import { CalendarHeader } from './CalendarHeader';
import { ContributorsPage } from './ContributorsPage';
import { SidePlaces } from './SidePlaces';
import { EventContributors, withContributions } from './EventContributors';
import { PEOPLE } from './contributorsMocks';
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
  // Renamed Schedule (2026-12-14 standup) so "calendar" can name what you follow; the key stays.
  { value: 'calendar', label: 'Schedule' },
  { value: 'map', label: 'Map' },
];

/* Production's own builder: through the events portal's LabOS sign-in, so a signed-in member isn't
   asked to log in again. IRL_SUBMIT_FORM_URL isn't readable client-side, so its value is passed in. */
/** Past opens on this many of the latest events (2026-12-03, "the last 10 or so"). */
const RECENT_PAST = 10;
/** The mock's follows on landing: one area and one city (a combination is a calendar of your own). */
const FOLLOWED_SEED: FollowView[] = [
  { focus: ['AI & Robotics'], city: [] },
  { focus: [], city: ['Berlin'] },
];
/* Curated calendars hidden for now (2026-12-22, Polina: "Hide Curated now"). Flip to true to bring back the
   Calendars page's Curated section and the seeded Founders & investors subscription. */
const SHOW_CURATED = false;
const FOLLOWED_CURATED_SEED = SHOW_CURATED ? ['founders'] : [];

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
  // `?view=schedule` (2026-12-14); old `?view=calendar` links still land on it.
  const view: View =
    viewParam === 'schedule' || viewParam === 'calendar' ? 'calendar' : viewParam === 'map' ? 'map' : 'list';
  const setView = (next: View) => setUrl({ view: next === 'list' ? null : next === 'calendar' ? 'schedule' : next });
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
  // Review: the head's ground (2026-12-08). White by default since 2026-12-22 (Polina, "add white header");
  // `?head=grey` puts the title, toolbar and pill rows back on the page's grey.
  const headWhite = searchParams.get('head') !== 'grey';
  /* 2026-12-22, "suggest how to improve those filters using mobbin" → "lets try": the calm bar.
     Page actions leave the filters (Circle, TravelPerk, Luma put "New event" by the title): Share goes
     to the header, Submit stays sticky but alone opposite the tabs (the 12-08 rule that it never scrolls
     away), with the labelled view switch beside it. Filters are one row in decision order: place, topic,
     then More filters at its end. No "All focus areas" pill: nothing picked means all, a
     picked area wears its own colour, and the applied-filters row's Clear all undoes a pick (Meetup's Reset).
     `?bar=current` keeps the bar as it was to compare. */
  const calmBar = searchParams.get('bar') !== 'current';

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
  // The quick filters picked right now, as a followable view (2026-12-10 standup: follow a set of filters).
  const currentView: FollowView = { focus: filters.focus, city: filters.city };
  const hasView = currentView.focus.length + currentView.city.length > 0;
  const setCity = (name: string | null) => setParam('city', name ? encodeMulti([name]) : undefined);

  const [sequence, setSequence] = useState<string[]>([]);
  const [notice, setNotice] = useState<EventNotice | null>(null);

  const todayIso = today ? iso(today) : '';

  /* Following (2026-12-03). The shared PL Events mock groups events into "calendars" you follow
     (focus-area and regional). That word is taken here: Calendar is a view. And no new noun is
     needed, because the two groupings are things this page already filters by: a focus area and a
     city. So you follow those, the way the feed follows a hashtag (newsfeed: tag click = filter +
     Follow). Your follows sit behind one "Followed" pill, the personal read, first in the row.
     2026-12-10, "let's do for focus areas as well; and we need to show this following list
     somewhere": a focus area is followed from its own header (one area picked), like a city, and
     your follows are listed in the side pane's Following card.
     Same day, "didn't Anuj say that we should allow to subscribe to multiple filters view?" (standup:
     follow a set of filters and get told when a new event matches, like job-board saved filters): what
     you follow is a VIEW, the focus areas and cities picked together. One area or one city is just the
     smallest view. Mock: one area, one city and one two-area view followed, so the card shows on landing. */
  /* Review (2026-12-17): Your calendars empty, `?calendars=empty`: nothing made, nothing followed.
     The switch resets the lists, so following or creating from the empty state fills them again. */
  const calendarsEmpty = searchParams.get('calendars') === 'empty';
  const [followed, setFollowed] = useState<FollowView[]>(() => (calendarsEmpty ? [] : FOLLOWED_SEED));
  /* Calendars (2026-12-14 standup): what you follow is now called a calendar (the view became
     Schedule). A focus area or a city followed above is the smallest one; a combination is saved
     as a named calendar of your own (the two-area view the mock used to follow is now one), and
     admins publish curated ones. calendars.ts. */
  const [mine, setMine] = useState<Calendar[]>(() => (calendarsEmpty ? [] : MINE_SEED));
  const [curated, setCurated] = useState<Calendar[]>(CURATED_SEED);
  const [followedCurated, setFollowedCurated] = useState<string[]>(() => (calendarsEmpty ? [] : FOLLOWED_CURATED_SEED));
  const lastCalendarsEmpty = useRef(calendarsEmpty);
  useEffect(() => {
    if (lastCalendarsEmpty.current === calendarsEmpty) return;
    lastCalendarsEmpty.current = calendarsEmpty;
    setFollowed(calendarsEmpty ? [] : FOLLOWED_SEED);
    setMine(calendarsEmpty ? [] : MINE_SEED);
    setFollowedCurated(calendarsEmpty ? [] : FOLLOWED_CURATED_SEED);
  }, [calendarsEmpty]);
  const calendarsSwitch = (
    <>
      <span className={v0.switchLabel}>Your calendars</span>
      <div className={clsx(v0.switch, home.reviewSwitch)} role="tablist" aria-label="Your calendars">
        {[
          { value: false, label: 'Some' },
          { value: true, label: 'Empty' },
        ].map((o) => (
          <button
            key={o.label}
            type="button"
            role="tab"
            aria-selected={calendarsEmpty === o.value}
            className={clsx(v0.switchBtn, calendarsEmpty === o.value && v0.switchBtnActive)}
            onClick={() => setUrl({ calendars: o.value ? 'empty' : null })}
          >
            {o.label}
          </button>
        ))}
      </div>
    </>
  );
  // Create a calendar: open with the filters it starts from; `curated` is an admin's New calendar.
  // `editing` opens the same modal on a calendar you made (2026-12-29).
  const [creating, setCreating] = useState<{ initial: CalendarFilters; curated: boolean; editing?: Calendar } | null>(
    null,
  );
  const [followToast, setFollowToast] = useState<string | null>(null);
  /* The toast says what was subscribed to; its Show scrolls to Your calendars and opens it on phones.
     The flying chip, card highlight and bell of 2026-12-21 were removed on 2026-12-29 ("remove this
     elaborated animation"): the new row simply appears. */
  const [calendarsShown, setCalendarsShown] = useState(0);
  const showYourCalendars = () => {
    // The pane renders twice (side column, and inline above the list below 1200px): pick the visible one.
    const card = Array.from(document.querySelectorAll<HTMLElement>('[data-your-calendars]')).find(
      (el) => el.offsetParent !== null,
    );
    if (!card) return;
    setFollowToast(null);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setCalendarsShown((n) => n + 1);
    // Once the section has opened, so it is centred at its full height.
    setTimeout(() => card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }), 50);
  };
  const isFollowed = (v: FollowView) => followed.some((f) => viewKey(f) === viewKey(v));
  const toggleFollow = (v: FollowView) => {
    const next = isFollowed(v)
      ? followed.filter((f) => viewKey(f) !== viewKey(v))
      : [...followed, { focus: [...v.focus], city: [...v.city] }];
    if (!isFollowed(v)) {
      setFollowToast(followLabel(v));
      setTimeout(() => setFollowToast(null), 5000);
    }
    setFollowed(next);
    // Unfollowing the last thing leaves the Following pill with nothing behind it.
    if (!next.length) setParam('following', undefined);
  };
  const isCuratedFollowed = (id: string) => followedCurated.includes(id);
  const toggleCurated = (id: string) => {
    const c = curated.find((x) => x.id === id);
    if (c && !isCuratedFollowed(id)) {
      setFollowToast(c.name);
      setTimeout(() => setFollowToast(null), 5000);
    }
    setFollowedCurated((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  };
  /** Save from the modal: yours joins Your calendars; an admin's is curated and followed by its maker. */
  const saveCalendar = (draft: CalendarDraft, asCurated: boolean) => {
    const taken = new Set([...mine, ...curated].map((c) => c.id));
    let id = slugify(draft.name);
    while (taken.has(id)) id = `${id}-2`;
    const cal: Calendar = { id, ...draft, curated: asCurated, visibility: asCurated ? 'members' : draft.visibility };
    if (asCurated) {
      setCurated((list) => [...list, cal]);
      setFollowedCurated((list) => [...list, id]);
    } else setMine((list) => [...list, cal]);
    setCreating(null);
    setFollowToast(cal.name);
    setTimeout(() => setFollowToast(null), 5000);
  };
  /* Edit and delete your own calendar (2026-12-29), as production's CalendarModal does it (LAB-3666/3667):
     Edit opens the create modal on its values, Delete asks first. The id stays on a rename, so a shared
     link keeps working. */
  const [calendarNote, setCalendarNote] = useState<{ verb: 'Saved' | 'Deleted'; name: string } | null>(null);
  const calendarNoteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noteCalendar = (verb: 'Saved' | 'Deleted', name: string) => {
    setFollowToast(null);
    setCalendarNote({ verb, name });
    if (calendarNoteTimer.current) clearTimeout(calendarNoteTimer.current);
    calendarNoteTimer.current = setTimeout(() => setCalendarNote(null), 5000);
  };
  const editCalendar = (c: Calendar) => setCreating({ initial: c.filters, curated: false, editing: c });
  const updateCalendar = (id: string, draft: CalendarDraft) => {
    setMine((list) => list.map((c) => (c.id === id ? { ...c, ...draft } : c)));
    setCreating(null);
    noteCalendar('Saved', draft.name);
  };
  const [deleting, setDeleting] = useState<Calendar | null>(null);
  // Removed only once its own page is left, so that page never flashes the events page without it.
  const [removing, setRemoving] = useState<string | null>(null);
  if (removing && searchParams.get('page') !== 'calendar') {
    setMine((list) => list.filter((c) => c.id !== removing));
    setRemoving(null);
  }
  const deleteCalendar = (c: Calendar) => {
    setDeleting(null);
    setCreating(null);
    setRemoving(c.id);
    noteCalendar('Deleted', c.name);
    if (searchParams.get('page') === 'calendar') router.replace(`${pathname}?page=calendars`);
  };
  /** The filters the page shows right now, as a calendar's starting point ("Save as calendar"). */
  const currentCalendarFilters = (): CalendarFilters => ({
    focus: decodeMulti(params.get('focus')),
    city: decodeMulti(params.get('city')),
    host: decodeMulti(params.get('host')),
    topic: decodeMulti(params.get('topic')),
  });
  const followingOnly = params.get('following') === 'true';
  const inFollowed = (e: CalEvent) => followed.some((v) => inView(e, v));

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
  // Show only where the page has Your calendars: the List view, not a calendar's page or Calendars.
  const calendarsCardOnPage = view === 'list' && !embed && !searchParams.get('page');
  const followToastEl = calendarNote ? (
    <FollowToast>
      {calendarNote.verb} <strong>{calendarNote.name}</strong>.
    </FollowToast>
  ) : followToast && !notice ? (
    <FollowToast action={calendarsCardOnPage ? { label: 'Show', onClick: showYourCalendars } : undefined}>
      You&apos;re subscribed to <strong>{followToast}</strong>. You&apos;ll get notified about new events and changes.
    </FollowToast>
  ) : null;

  const createModalEl = (
    <>
      {creating && (
        <CreateCalendarModal
          onClose={() => setCreating(null)}
          onCreate={(draft) =>
            creating.editing ? updateCalendar(creating.editing.id, draft) : saveCalendar(draft, creating.curated)
          }
          editing={creating.editing}
          onDelete={() => creating.editing && setDeleting(creating.editing)}
          confirming={deleting !== null}
          initial={creating.initial}
          cities={upcomingCities(todayIso).map((c) => c.city)}
          todayIso={todayIso}
          curated={creating.curated}
        />
      )}
      {/* On <body>, over the modal, as production mounts it. */}
      {deleting &&
        createPortal(
          <ConfirmDialog
            isOpen
            title={`Delete ${deleting.name}?`}
            desc={
              deleting.visibility === 'private'
                ? 'You’ll stop getting notified about its events.'
                : 'You’ll stop getting notified about its events, and people who subscribe to it lose it from their calendars.'
            }
            confirmTitle="Delete"
            onClose={() => setDeleting(null)}
            onConfirm={() => deleteCalendar(deleting)}
          />,
          document.body,
        )}
    </>
  );
  // Review: who is looking at Calendars (2026-12-14): admins can publish curated calendars. `?viewer=admin`.
  const admin = searchParams.get('viewer') === 'admin';
  const pageParam = searchParams.get('page');

  // Calendars (2026-12-14; was Focus areas & cities, `?page=follow`): what you can follow. BrowseFollows.tsx.
  if (pageParam === 'calendars' || pageParam === 'follow') {
    return (
      <>
        <PrototypeNavBar
          hasUnreadNews={false}
          active
          isLoggedIn
          onSignIn={() => {}}
          onSignUp={() => {}}
          {...navExtras}
        />
        <PrototypeMobileNav hasUnreadNews={false} />
        <div className={feed.reviewBand}>
          <div className={feed.reviewRow}>
            <div className={v0.switchBar}>
              <span className={v0.switchLabel}>Viewer</span>
              <div className={clsx(v0.switch, home.reviewSwitch)} role="tablist" aria-label="Viewer">
                {[
                  { value: false, label: 'Member' },
                  { value: true, label: 'Admin' },
                ].map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    role="tab"
                    aria-selected={admin === o.value}
                    className={clsx(v0.switchBtn, admin === o.value && v0.switchBtnActive)}
                    onClick={() => setUrl({ viewer: o.value ? 'admin' : null })}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
              <span className={clsx(v0.switchNote, feed.reviewNote)}>
                {admin ? 'Admins publish curated calendars for everyone.' : 'Members create calendars for themselves.'}
              </span>
              {calendarsSwitch}
            </div>
          </div>
        </div>
        <BrowseFollows
          backHref={pathname}
          todayIso={todayIso}
          upcoming={CAL_EVENTS.filter((e) => isUpcoming(e, todayIso))}
          followed={followed}
          isFollowed={isFollowed}
          onToggle={toggleFollow}
          labelOf={followLabel}
          tileStyle={cityTile}
          memberCity={memberCity}
          mine={mine}
          curated={SHOW_CURATED ? curated : []}
          isCuratedFollowed={isCuratedFollowed}
          onToggleCurated={toggleCurated}
          onCreate={(asCurated) => setCreating({ initial: NO_FILTERS, curated: asCurated })}
          onEdit={editCalendar}
          admin={admin}
        />
        {createModalEl}
        {followToastEl}
      </>
    );
  }

  // Event contributors as a page (2026-12-14): People | Teams cards, the R&D mock's People view. ContributorsPage.tsx.
  if (searchParams.get('page') === 'contributors') {
    const since = `${Number(todayIso.slice(0, 4)) - 1}${todayIso.slice(4)}`;
    const counts = new Map<string, number>();
    CAL_EVENTS.filter((e) => e.startDate >= since).forEach((e) =>
      DETAILS[e.uid].hosts.forEach((h) => counts.set(h, (counts.get(h) ?? 0) + 1)),
    );
    return (
      <>
        <PrototypeNavBar
          hasUnreadNews={false}
          active
          isLoggedIn
          onSignIn={() => {}}
          onSignUp={() => {}}
          {...navExtras}
        />
        <PrototypeMobileNav hasUnreadNews={false} />
        <ContributorsPage
          backHref={pathname}
          teams={withContributions(counts)}
          initialTab={searchParams.get('tab') === 'teams' ? 'teams' : 'people'}
        />
      </>
    );
  }

  if (searchParams.get('page') === 'mine') {
    return (
      <>
        <PrototypeNavBar
          hasUnreadNews={false}
          active
          isLoggedIn
          onSignIn={() => {}}
          onSignUp={() => {}}
          {...navExtras}
        />
        <PrototypeMobileNav hasUnreadNews={false} />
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
  /* Event contributors (2026-12-10; was the side pane's Who hosts card, 2026-12-08): teams by
     events hosted from a year ago on (past and coming up). EventContributors adds what else each
     team did and sorts them. */
  const yearAgo = `${Number(todayIso.slice(0, 4)) - 1}${todayIso.slice(4)}`;
  const hostCounts = new Map<string, number>();
  CAL_EVENTS.filter((e) => e.startDate >= yearAgo).forEach((e) =>
    DETAILS[e.uid].hosts.forEach((h) => hostCounts.set(h, (hostCounts.get(h) ?? 0) + 1)),
  );
  const contributorTeams = withContributions(hostCounts);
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
    if (view !== 'list') p.set('view', view === 'calendar' ? 'schedule' : view);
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
  const embedFilters = [...(followingOnly ? ['Subscribed'] : []), ...appliedChips(params, true).map((c) => c.label)];
  const embedScope = [
    view === 'calendar' ? `${calMode === 'month' ? 'Month' : 'Week'} schedule` : `${viewLabel} view`,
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
    /* Your calendars (2026-12-14): the ones you made, the curated ones you follow, then the focus areas
       and cities you follow. A calendar or a focus area opens its own page; a city filters the list. */
    following: [
      ...[...mine, ...curated.filter((c) => isCuratedFollowed(c.id))].map((c) => ({
        focus: c.filters.focus,
        city: c.filters.city,
        key: `cal:${c.id}`,
        label: c.name,
        fullLabel: c.name,
        count: railEvents.filter((e) => inCalendar(e, c.filters)).length,
        href: `${pathname}?page=calendar&id=${c.id}`,
        locked: !c.curated && c.visibility === 'private',
      })),
      ...followed.map((v) => ({
        ...v,
        key: viewKey(v),
        label: followShortLabel(v),
        fullLabel: followLabel(v),
        count: railEvents.filter((e) => inView(e, v)).length,
        href:
          v.focus.length === 1 && !v.city.length
            ? `${pathname}?page=area&focus=${encodeURIComponent(v.focus[0])}`
            : undefined,
      })),
    ],
    // The empty state's focus areas, subscribed to right in the card (2026-12-29).
    suggested: (mine.length + followedCurated.length + followed.length ? [] : FOCUS_AREAS).map((area) => ({
      area,
      count: railEvents.filter((e) => inView(e, { focus: [area], city: [] })).length,
      href: `${pathname}?page=area&focus=${encodeURIComponent(area)}`,
    })),
    onSubscribe: (area: string) => toggleFollow({ focus: [area], city: [] }),
    activeFollow: hasView ? viewKey(currentView) : null,
    calendarsShown,
    browseHref: `${pathname}?page=calendars`,
    onCreate: () => setCreating({ initial: NO_FILTERS, curated: false }),
    // A follow row is a shortcut to that view: it sets both quick filters to the view's own.
    onPickFollow: (v: FollowView) => {
      const next = new URLSearchParams(params.toString());
      next.delete('focus');
      next.delete('city');
      if (v.focus.length) next.set('focus', encodeMulti(v.focus));
      if (v.city.length) next.set('city', encodeMulti(v.city));
      setAllParams(next);
    },
  };
  /* Who hosts (2026-12-17): the teams behind the list in view, most events first, top 5. Desktop
     pane only; below 1200px the pane sits above the list and the contributors section covers it. */
  const listHostCounts = new Map<string, number>();
  scoped.forEach((e) => DETAILS[e.uid].hosts.forEach((h) => listHostCounts.set(h, (listHostCounts.get(h) ?? 0) + 1)));
  const listHosts = Array.from(listHostCounts, ([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 5);
  const sidePlaces = (
    <SidePlaces
      {...sideProps}
      hosts={listHosts}
      onPickHost={(h) => setParam('host', encodeMulti([h]))}
      contributorsHref={`${pathname}?page=contributors`}
    />
  );
  /* Phones and tablets (2026-12-29): the cards fold into one block of rows, so the list starts on the
     first screen instead of ~700px down. */
  const sideInline = <SidePlaces {...sideProps} collapsible />;

  /* A calendar's own page (2026-12-14 standup): `?page=area&focus=Neurotech` for a focus area,
     `?page=calendar&id=` for a curated calendar or one of yours. R&D wants to send people to one
     area's events "and see nothing else": the global nav stays, the events page's filters, pill rows,
     side pane and contributors don't. Live & upcoming | Past, then the list. */
  const pageArea = pageParam === 'area' ? searchParams.get('focus') : null;
  const pageCal = pageParam === 'calendar' ? [...mine, ...curated].find((c) => c.id === searchParams.get('id')) : null;
  if ((pageArea && FOCUS_AREAS.includes(pageArea)) || pageCal) {
    const calFilters: CalendarFilters = pageArea ? { ...NO_FILTERS, focus: [pageArea] } : pageCal!.filters;
    const title = pageArea ?? pageCal!.name;
    const matching = CAL_EVENTS.filter((e) => inCalendar(e, calFilters));
    const live = matching
      .filter((e) => isUpcoming(e, todayIso))
      .sort((a, b) => listDay(a, todayIso).localeCompare(listDay(b, todayIso)));
    const gone = matching.filter((e) => !isUpcoming(e, todayIso)).sort((a, b) => b.startDate.localeCompare(a.startDate));
    const shown = past ? gone : live;
    const next = live[0] ? at(live[0].startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : null;
    const areaView: FollowView = { focus: pageArea ? [pageArea] : [], city: [] };
    const followingThis = pageArea ? isFollowed(areaView) : pageCal!.curated ? isCuratedFollowed(pageCal!.id) : true;
    const calSrc = () => {
      const p = new URLSearchParams();
      if (calFilters.focus.length) p.set('focus', encodeMulti(calFilters.focus));
      if (calFilters.city.length) p.set('city', encodeMulti(calFilters.city));
      if (calFilters.host.length) p.set('host', encodeMulti(calFilters.host));
      if (calFilters.topic.length) p.set('topic', encodeMulti(calFilters.topic));
      p.set('embed', '1');
      return `${window.location.origin}${pathname}?${p.toString()}`;
    };
    const kicker = pageArea ? (
      'Focus area'
    ) : pageCal!.curated ? (
      'Curated calendar'
    ) : (
      <>
        {pageCal!.visibility === 'private' && <LockIcon width={12} height={12} aria-hidden />}
        Your calendar · {visibilityLabel(pageCal!.visibility)}
      </>
    );
    return (
      <FocusPreferProvider value={calFilters.focus}>
        <PrototypeNavBar hasUnreadNews={false} active isLoggedIn onSignIn={() => {}} onSignUp={() => {}} {...navExtras} />
        <PrototypeMobileNav hasUnreadNews={false} />
        <div className={s.page}>
          <div className={s.container} style={{ '--events-stuck': '80px' } as CSSProperties}>
            <CalendarHeader
              backHref={pathname}
              art={
                <CoverArt
                  seed={pageArea ?? pageCal!.id}
                  palette={calFilters.focus.length === 1 ? FOCUS_PALETTES[calFilters.focus[0]] : undefined}
                />
              }
              kicker={kicker}
              title={title}
              description={pageArea ? FOCUS_DESCRIPTIONS[pageArea] : pageCal!.description || undefined}
              meta={[
                pageCal ? filtersSummary(calFilters) : '',
                `${live.length} live & upcoming${next ? ` · next ${next}` : ''}`,
              ]
                .filter(Boolean)
                .join(' · ')}
              actions={
                <>
                  {/* Your own calendar is yours to keep, not to follow. */}
                  {(pageArea || pageCal!.curated) && (
                    <FollowButton verb="subscribe"
                      following={followingThis}
                      onClick={() => (pageArea ? toggleFollow(areaView) : toggleCurated(pageCal!.id))}
                      name={title}
                      size="s"
                      bell
                    />
                  )}
                  {pageCal && !pageCal.curated && (
                    <>
                      <Button style="border" variant="neutral" size="s" onClick={() => editCalendar(pageCal)}>
                        Edit
                      </Button>
                      <Button style="border" variant="neutral" size="s" onClick={() => setDeleting(pageCal)}>
                        Delete
                      </Button>
                    </>
                  )}
                  <ShareViewMenu
                    href={() => window.location.href}
                    onEmbed={() => setEmbedOpen(true)}
                    viewName={`${title} page`}
                    past={past}
                    filters={[]}
                  />
                </>
              }
            />
            <div className={s.calTabs} role="tablist" aria-label="When">
              {[
                { value: false, label: 'Live & upcoming', count: live.length },
                { value: true, label: 'Past', count: gone.length },
              ].map((o) => (
                <button
                  key={o.label}
                  type="button"
                  role="tab"
                  aria-selected={past === o.value}
                  className={clsx(s.scopeBtn, past === o.value && s.scopeBtnActive)}
                  onClick={() => setUrl({ when: o.value ? 'past' : null })}
                >
                  {o.label}
                  <span className={s.scopeCount}>{o.count}</span>
                </button>
              ))}
            </div>
            <ListView
              events={shown}
              past={past}
              todayIso={todayIso}
              goingUids={goingUids}
              highlightUid={highlightUid}
              onOpen={open}
              onClear={() => router.push(pathname)}
            />
          </div>
        </div>
        {drawer}
        {embedOpen && (
          <EmbedModal
            isOpen
            onClose={() => setEmbedOpen(false)}
            src={calSrc()}
            scope={`${title} · ${past ? 'Past events' : 'Live & upcoming events'}`}
            filterLabels={[title]}
          />
        )}
        {createModalEl}
        {followToastEl}
      </FocusPreferProvider>
    );
  }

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

  // The applied-filters row, drawn twice: on the page (desktop) and in the sticky block (below 1024px).
  const phoneChips = appliedChips(params, true);
  const resultCount = (shownPast ? pastMatching : upcoming).length;
  const chipButton = (chip: Chip) => (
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
  );
  const clearAll = (
    <button type="button" className={s.clear} onClick={clearParams}>
      Clear all
    </button>
  );
  // 2026-12-14: any filters picked can become a calendar (the rail's hosts and topics included).
  const saveAsCalendar = hasAnyFilter(currentCalendarFilters()) && (
    <button
      type="button"
      className={s.saveCalendar}
      onClick={() => setCreating({ initial: currentCalendarFilters(), curated: false })}
    >
      Save as calendar
    </button>
  );

  // List view's own top: a city header when scoped, else nothing (2026-12-04 review: Near you and the
  // cities moved from the top to the side pane under the calendar, smaller; see SidePlaces).
  const listBands = !showTopBands ? null : city && !filters.focus.length ? (
    <div className={s.listBands}>
      <CityHeader
        city={city}
        summary={past ? undefined : citySummary}
        events={scoped}
        past={past}
        onBack={() => setCity(null)}
        tileStyle={cityTile}
      />
    </div>
  ) : hasView ? (
    <div className={s.listBands}>
      <ViewHeader
        view={currentView}
        events={scoped}
        past={past}
        onBack={() => {
          const next = new URLSearchParams(params.toString());
          next.delete('focus');
          next.delete('city');
          setAllParams(next);
        }}
        pageHref={
          currentView.focus.length === 1 && !currentView.city.length
            ? `${pathname}?page=area&focus=${encodeURIComponent(currentView.focus[0])}`
            : undefined
        }
        saved={(() => {
          const c = mine.find((x) => viewKey(x.filters) === viewKey(currentView) && !x.filters.host.length && !x.filters.topic.length);
          return c ? { name: c.name, href: `${pathname}?page=calendar&id=${c.id}` } : undefined;
        })()}
        onSave={() => setCreating({ initial: currentCalendarFilters(), curated: false })}
      />
    </div>
  ) : null;

  /* The rail's door. Desktop only: phones have MobileFilterWrapper's pill below. */
  const moreFiltersBtn = (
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
  );
  /* The view switch keeps its labels in both bars (2026-12-22, "tabs should still have labels": icons
     alone made List / Schedule / Map a guess). */
  const viewSwitch = (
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
  );
  /* One Share button with two options, copy this view's link or embed it (2026-12-04 review: "Copy
     view link isn't clear"). It replaced Copy view link and Embed. */
  const shareMenu = (
    <ShareViewMenu
      href={pageHref}
      onEmbed={() => setEmbedOpen(true)}
      viewName={embedScope[0]}
      past={past}
      filters={embedFilters}
    />
  );

  const content = (
    <div className={clsx(s.page, headWhite && s.pageHeadWhite)}>
      <div
        className={s.container}
        style={stuckBottom === null ? undefined : ({ '--events-stuck': `${stuckBottom}px` } as CSSProperties)}
      >
        <header className={s.header}>
          <div className={s.headerText}>
            <h1 className={s.title}>Events</h1>
            {/* Event contributors in the lede (2026-12-11, option 2 of "any other ideas?"): the rail card
                sat below the fold, and the header button competed with My Submissions. The page's own
                sentence says who makes the events, and the names scroll to the section. */}
            <p className={s.lede}>
              {/* Shorter (2026-12-11, "we need to make it shorter"): the site is the network, so the
                  lede drops "across the Protocol Labs network". */}
              Meetups, conferences and office hours, run by{' '}
              {/* No faces (2026-12-11, "remove avatars from there"): plain text links in the sentence.
                  2026-12-14, "we should have a link to this page from events page": each count opens the
                  Event contributors page on its own tab (it used to scroll to the section below). */}
              <Link href={`${pathname}?page=contributors&tab=teams`} className={s.ledeContributors}>
                {contributorTeams.length} teams
              </Link>{' '}
              and{' '}
              <Link href={`${pathname}?page=contributors`} className={s.ledeContributors}>
                {PEOPLE.length} people
                <ArrowBackIcon aria-hidden className={s.textLinkIcon} />
              </Link>
            </p>
          </div>
          {/* Submit an event and My submissions are one Submissions menu in the sticky bars (2026-12-29), at
              every width, so the header keeps only Share: a page action, by the title. On phones it is the
              icon alone. */}
          {calmBar && (
            <div className={s.headerActions}>
              <div className={s.headerShare}>{shareMenu}</div>
            </div>
          )}
        </header>

        {/* The toolbar sits right under the header (2026-11-20): the city bands below it belong to
            List view, so switching views changes only what is under the switch and the switch never
            moves under the pointer (it used to sit below the bands and jump ~490px up). */}
        <div ref={setHeadEl} className={clsx(s.stickyHead, headStuck && s.stickyHeadStuck)} style={{ top: headTop }}>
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
              {calmBar ? (
                /* Calm bar: the labelled view switch fits only here ("tabs should still have labels"); it
                   says how events are shown, so it sits with the tabs, not in the filter row. */
                viewSwitch
              ) : (
                <>
                  {moreFiltersBtn}
                  {viewSwitch}
                  {shareMenu}
                </>
              )}
              <SubmissionsMenu submitHref={SUBMIT_HREF} mineHref={`${pathname}?page=mine`} className={s.toolbarSubmit} />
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
                /* Each view leads with its glyph, so the pill needs no "View:" label: with it, "Schedule"
                   ran under Submit on a phone (2026-12-29). */
                sortOptions={VIEW_OPTIONS.map(({ value, label }) => ({
                  value,
                  label: (
                    <span className={s.mobileViewLabel}>
                      <ViewIcon view={value} />
                      {label}
                    </span>
                  ),
                }))}
                onSortChange={(v) => setView(v as View)}
                onClearFilters={clearParams}
                renderFilter={(onClose) => (
                  <EventsFilterView events={railEvents} goingCount={plans.length} onClose={onClose} />
                )}
              />
            </div>
            <SubmissionsMenu submitHref={SUBMIT_HREF} mineHref={`${pathname}?page=mine`} className={s.mobileSubmit} />
          </div>

          <FocusRow
            events={railEvents}
            selected={filters.focus}
            followingOnly={followingOnly}
            onPick={(next) => setParam('focus', next.length ? encodeMulti(next) : undefined)}
            onFollowing={(on) => setParam('following', on ? 'true' : undefined)}
            calm={calmBar}
            trailing={
              calmBar ? (
                <span className={s.focusRowEnd}>{moreFiltersBtn}</span>
              ) : undefined
            }
            leading={
              <LocationPicker
                events={railEvents}
                selected={filters.city}
                onPick={(next) => setParam('city', next.length ? encodeMulti(next) : undefined)}
              />
            }
          />

          {/* Phones and tablets: what is applied, in the sticky block under the Filters bar (2026-12-28 standup:
              selected filters visible on top, "especially on mobile"; 12-21: the result count stays while you
              scroll). Focus area and city are chips here too, because their pills scroll sideways and slide
              away. The count is the selected tab's own. One line that scrolls; nothing applied, no row. */}
          {phoneChips.length > 0 && (
            <div className={s.phoneApplied}>
              <span className={s.phoneCount} aria-live="polite">
                {resultCount === 1 ? '1 event' : `${resultCount} events`}
              </span>
              <div className={s.phoneChips} role="group" aria-label="Applied filters">
                {phoneChips.map(chipButton)}
                {clearAll}
                {/* The List view's header already offers it for a focus area or a city. */}
                {!(view === 'list' && hasView) && saveAsCalendar}
              </div>
            </div>
          )}
        </div>

        {chips.length > 0 && (
          <div className={clsx(s.chips, railOpen && s.chipsRailOpen)} aria-label="Applied filters">
            {chips.map(chipButton)}
            {clearAll}
            {saveAsCalendar}
          </div>
        )}

        <div className={s.layout}>
          <div className={s.main}>
            {listBands}
            {viewBody}
            {/* Event contributors (2026-12-10; two tiles since the 2026-12-14 standup): a section under
                the List view, People and Teams, each opening the Event contributors page. */}
            {view === 'list' && <EventContributors teams={contributorTeams} />}
          </div>
          {/* The Your plans rail was removed 2026-11-17; your events are the Going filter and your profile. */}
        </div>
      </div>
    </div>
  );

  return (
    <FocusPreferProvider value={filters.focus}>
      <PrototypeNavBar hasUnreadNews={false} active isLoggedIn onSignIn={() => {}} onSignUp={() => {}} {...navExtras} />
      <PrototypeMobileNav hasUnreadNews={false} />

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
            {calendarsSwitch}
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
                { value: 'white', label: 'White' },
                { value: 'grey', label: 'Grey' },
              ].map((o) => {
                const active = (o.value === 'white') === headWhite;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={clsx(v0.switchBtn, active && v0.switchBtnActive)}
                    onClick={() => setUrl({ head: o.value === 'white' ? null : 'grey' })}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
            <span className={v0.switchLabel}>Filter bar</span>
            <div className={clsx(v0.switch, home.reviewSwitch)} role="tablist" aria-label="Filter bar">
              {[
                { value: 'calm', label: 'Calm' },
                { value: 'current', label: 'Current' },
              ].map((o) => {
                const active = (o.value === 'calm') === calmBar;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={clsx(v0.switchBtn, active && v0.switchBtnActive)}
                    onClick={() => setUrl({ bar: o.value === 'calm' ? null : 'current' })}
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

      {createModalEl}
      {followToastEl}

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
  tileStyle,
}: {
  tileStyle: CityTileStyle;
  city: string;
  summary?: CitySummary;
  events: CalEvent[];
  past?: boolean;
  onBack: () => void;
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
          <div className={s.cityHeaderName}>
            <h2 id="city-title" className={s.cityHeaderTitle}>
              {city}
            </h2>
            {/* No Subscribe here (2026-12-29, "allow subscribing only from calendars rail"): see SidePlaces. */}
          </div>
          <p className={s.cityHeaderMeta}>
            {events.length} {past ? 'past' : 'live & upcoming'} {events.length === 1 ? 'event' : 'events'}
            {first && ` · ${spanLabel(first, last)}`}
            {zone && ` · Times in ${city} time (${zone})`}
          </p>
        </div>
      </div>
    </section>
  );
}

/* ---------- Following a view ----------
   What you follow is the set of quick filters picked together (2026-12-10 standup, "allow to
   subscribe to multiple filters view"): focus areas (any of them) and cities (any of them). One area
   or one city is the smallest view. */
export type FollowView = { focus: string[]; city: string[] };

/** The same view however its filters were picked. */
const viewKey = (v: FollowView) => `${[...v.focus].sort().join('|')}@${[...v.city].sort().join('|')}`;

/** Where a view's cities read after its areas: "in Berlin", but "online" (2026-12-10: "in Online"). */
const cityPhrase = (city: string) => (city === 'Online' ? 'online' : `in ${city}`);

/** The full name, for toasts and labels: "Digital Human Rights + Economies & Governance in Berlin, Paris". */
const followLabel = (v: FollowView) => {
  const focus = v.focus.join(' + ');
  const city = v.city.join(', ');
  if (focus && city) return v.city.length === 1 ? `${focus} ${cityPhrase(city)}` : `${focus} in ${city}`;
  return focus || city;
};

/**
 * The short name (2026-12-10, "+n with hover maybe?", on a three-area title that ran the width of
 * the page): the first area and the first city, each with "+N" for the rest.
 */
export const followShortLabel = (v: FollowView) => {
  const more = (list: string[]) => (list.length > 1 ? ` +${list.length - 1}` : '');
  const focus = v.focus.length ? `${v.focus[0]}${more(v.focus)}` : '';
  const city = v.city.length ? `${v.focus.length ? cityPhrase(v.city[0]) : v.city[0]}${more(v.city)}` : '';
  return [focus, city].filter(Boolean).join(' ');
};

/** "+N" in a view's title; hover or focus lists the rest. */
function MoreNames({ names }: { names: string[] }) {
  return (
    <Tooltip
      asChild
      // Below: above, the sticky filter bar covers it.
      side="bottom"
      align="center"
      trigger={
        <span className={s.moreNames} tabIndex={0} aria-label={`and ${names.join(', ')}`}>
          +{names.length}
        </span>
      }
      content={
        <div className={s.moreNamesTip}>
          {names.map((n) => (
            <div key={n}>{n}</div>
          ))}
        </div>
      }
    />
  );
}

const inView = (e: CalEvent, v: FollowView) =>
  (!v.focus.length || focusAreasOf(e.uid).some((f) => v.focus.includes(f))) &&
  (!v.city.length || v.city.includes(e.city));

/**
 * The picked view, when it isn't one city (that keeps its city header). 2026-12-10: first for one
 * focus area ("let's do for focus areas as well"), the city header's pattern with the area's cover
 * art; then for any set of focus areas and cities, so a combination is followed the same way as one
 * area. The tile shows only for a single area; a combination is named by its title.
 */
function ViewHeader({
  view,
  events,
  past = false,
  onBack,
  pageHref,
  saved,
  onSave,
}: {
  view: FollowView;
  events: CalEvent[];
  past?: boolean;
  onBack: () => void;
  /** One focus area: its own page. */
  pageHref?: string;
  /** A combination you already saved as a calendar. */
  saved?: { name: string; href: string };
  /** A combination: save it as a named calendar. */
  onSave: () => void;
}) {
  /* 2026-12-14 standup: one focus area is already a calendar, so it is followed; a combination gets a
     name first ("Save as calendar" opens Create a calendar with these filters). */
  const single = view.focus.length + view.city.length === 1;
  const first = events.reduce((m, e) => (e.startDate < m ? e.startDate : m), events[0]?.startDate ?? '');
  const last = events.reduce((m, e) => (e.endDate > m ? e.endDate : m), first);
  const label = followLabel(view);
  const area = view.focus.length === 1 ? view.focus[0] : null;
  const back = !view.city.length ? 'All focus areas' : !view.focus.length ? 'All cities' : 'All events';
  return (
    <section className={s.cityHeader} aria-labelledby="view-title">
      <button type="button" className={s.back} onClick={onBack}>
        <ArrowBackIcon width={16} height={16} />
        {back}
      </button>
      <div className={s.cityHeaderRow}>
        {area && (
          <span className={clsx(s.cityThumb, s.cityThumbLarge)} aria-hidden>
            <CoverArt seed={area} palette={FOCUS_PALETTES[area]} className={s.focusThumbArt} />
          </span>
        )}
        <div>
          <div className={s.cityHeaderName}>
            {/* The first area and city, "+N" for the rest (hover lists them); the full name is the label. */}
            {/* A flex row of pieces: the Tooltip wraps each +N in its own (flex) div, which would break a
                line of running text (reference-tooltip-wraps-trigger). */}
            <h2 id="view-title" className={clsx(s.cityHeaderTitle, s.viewTitle)} aria-label={label}>
              {view.focus.length > 0 && <span>{view.focus[0]}</span>}
              {view.focus.length > 1 && <MoreNames names={view.focus.slice(1)} />}
              {view.city.length > 0 && <span>{view.focus.length ? cityPhrase(view.city[0]) : view.city[0]}</span>}
              {view.city.length > 1 && <MoreNames names={view.city.slice(1)} />}
            </h2>
            {/* No Subscribe here (2026-12-29, "allow subscribing only from calendars rail"): see SidePlaces.
                A combination can still be saved as a calendar of your own. */}
            {single ? null : saved ? (
              <Link href={saved.href} className={s.savedAs}>
                <CheckIcon width={14} height={14} aria-hidden />
                Saved as {saved.name}
              </Link>
            ) : (
              <Button style="fill" variant="primary" size="s" onClick={onSave} className={s.btn}>
                <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden>
                  <path d="M9 3.75V14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <path d="M3.75 9H14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                Save as calendar
              </Button>
            )}
          </div>
          {/* No focus-area definition here (2026-12-17, "make it smaller or even remove"): in the filtered
              list the header is a filter's caption, and the definition lives on the area's own page
              (Open X's page) and its Calendars card. */}
          <p className={s.cityHeaderMeta}>
            {events.length} {past ? 'past' : 'live & upcoming'} {events.length === 1 ? 'event' : 'events'}
            {first && ` · ${spanLabel(first, last)}`}
            {pageHref && (
              <>
                {' · '}
                <Link href={pageHref} className={s.viewPageLink}>
                  Open {area}’s page
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

/* ---------- Event tile (Near you) ---------- */

/** "Thu, Nov 19 · 6:00 PM"; a multi-day event reads its span ("Tue, Dec 1 – 5"). */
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
            <img key={a.uid} src={memberAvatar(a.name)} alt="" width={20} height={20} />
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

/** The live list opens on this many events and grows by as many per "Show more events". */
const LIST_STEP = 20;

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
  /* Show more events (2026-12-10, "If there are more events? Should we add Show more?"): the live
     list opens on its first LIST_STEP events, cut at the end of a day so no day is split, and each
     press adds LIST_STEP more. A new filter starts over. Past keeps its own "Show all N past events". */
  const [limit, setLimit] = useState(LIST_STEP);
  const eventsKey = events.map((e) => e.uid).join(',');
  useEffect(() => setLimit(LIST_STEP), [eventsKey]);
  const pendingDay = useRef<string | null>(null);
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
  /* The days the cut keeps: whole days, until at least `limit` events are in. */
  const shownDays = past
    ? days
    : days.reduce<{ list: typeof days; n: number }>(
        (acc, d) => (acc.n >= limit ? acc : { list: [...acc.list, d], n: acc.n + d.events.length }),
        { list: [], n: 0 },
      ).list;
  const hiddenCount = events.length - shownDays.reduce((n, d) => n + d.events.length, 0);
  const shownKey = shownDays.map((d) => d.day).join(',');
  /* A day picked on the side calendar beyond the cut: the list grows to it, then scrolls there. */
  useEffect(() => {
    const day = pendingDay.current;
    if (!day) return;
    pendingDay.current = null;
    requestAnimationFrame(() =>
      document.querySelector(`[data-list-day="${day}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  }, [shownKey]);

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

  const goTo = (day: string) => {
    if (!shownDays.some((d) => d.day === day)) {
      const upTo = days.findIndex((d) => d.day === day);
      if (upTo >= 0) {
        pendingDay.current = day;
        setLimit(days.slice(0, upTo + 1).reduce((n, d) => n + d.events.length, 0));
        return;
      }
    }
    document.querySelector(`[data-list-day="${day}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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
          {timeline(shownDays, events, past)}
        </div>
        {hiddenCount > 0 && (
          <div className={s.listMore}>
            <Button style="border" variant="neutral" size="s" onClick={() => setLimit((n) => n + LIST_STEP)}>
              Show more events ({hiddenCount})
            </Button>
          </div>
        )}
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
  leading,
  trailing,
  calm = false,
}: {
  /** Calm bar (2026-12-22): no "All focus areas" pill, and a picked area wears its own colour. */
  calm?: boolean;
  /** More filters and the view switch, pushed to the row's end (calm bar). */
  trailing?: ReactNode;
  /** Counts are over the events in scope (upcoming or past), before any filter. */
  events: CalEvent[];
  selected: string[];
  followingOnly: boolean;
  onPick: (next: string[]) => void;
  onFollowing: (on: boolean) => void;
  /** The location picker, first in the row (2026-12-21), then a divider. */
  leading?: ReactNode;
}) {
  const areas = FOCUS_AREAS.map((name) => ({
    name,
    count: events.filter((e) => focusAreasOf(e.uid).includes(name)).length,
  })).filter((a) => a.count > 0);
  const all = !selected.length && !followingOnly;

  return (
    <div className={clsx(s.focusRow, calm && s.focusRowCalm)} role="group" aria-label="Focus area">
      {leading}
      {leading && <span className={s.rowDivider} aria-hidden />}
      {/* No Followed pill (2026-12-04, "remove followed"). The calm bar has no All pill: nothing
          picked already means all, and the applied-filters row's Clear all undoes a pick. */}
      {!calm && (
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
      )}
      {areas.map(({ name, count }) => {
        const on = selected.includes(name);
        return (
          <button
            key={name}
            type="button"
            aria-pressed={on}
            className={clsx(news.cat, s.focusPill, on && news.catActive, calm && s.focusPillTint)}
            style={calm ? ({ '--focus-c': FOCUS_COLORS[name] } as CSSProperties) : undefined}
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
      {trailing}
    </div>
  );
}

/* ---------- Location, up top (2026-12-08; one picker since 2026-12-21) ----------
   2026-12-08: a second pill row from the R&D mock's location strip ("clean and very quick and
   doesn't take too much space on the top"), six cities and "+N cities".
   2026-12-21, "improve this using mobbin": two rows, each led by a filled "All", made the resting
   state the loudest thing on the page. Event sites (Spotify Live Events, SeatGeek, Meetup,
   Care.com) put location in ONE pin pill that opens a city picker, so the strip is now that pill,
   first in the focus row (first so a phone's sideways-scrolling row shows it), then a divider.
   The menu is production's SortDropdown menu (base-ui Menu + its stylesheet); cities are checkbox
   items, busiest first, with counts, and the menu stays open while you tick. Online events have no
   city, so they are under the rail's Mode. The picker and the rail's City checkbox are one
   selection; exactly one city scopes the List view to its header.
   2026-12-21 standup: "Search by your city" on top of the menu (the rail's production FilterSearch
   field), so a member types their city instead of scrolling the list. Typing narrows the cities;
   Anywhere stays. No match reads "No events in <city> yet". */

function LocationPicker({
  events,
  selected,
  onPick,
}: {
  events: CalEvent[];
  selected: string[];
  onPick: (next: string[]) => void;
}) {
  const counts = new Map<string, number>();
  events
    .filter((e) => DETAILS[e.uid].mode !== 'Virtual')
    .forEach((e) => counts.set(e.city, (counts.get(e.city) ?? 0) + 1));
  const cities = Array.from(counts, ([name, count]) => ({ name, count })).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = q ? cities.filter((c) => c.name.toLowerCase().includes(q)) : cities;
  const picked = selected.length > 0;
  const label = !picked ? 'Anywhere' : selected.length === 1 ? selected[0] : `${selected[0]} +${selected.length - 1}`;

  return (
    <Menu.Root modal={false} onOpenChange={(open) => !open && setQuery('')}>
      <Menu.Trigger
        className={clsx(news.cat, s.focusPill, s.locationTrigger, picked && s.locationPicked)}
        aria-label={picked ? `Location: ${selected.join(', ')}` : 'Location: anywhere'}
      >
        <PinIcon />
        {label}
        <svg className={s.locationCaret} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className={sortMenu.positioner} align="start" sideOffset={6}>
          <Menu.Popup className={clsx(sortMenu.menu, sortMenu.menuStart, s.locationMenu)}>
            <div className={clsx(searchField.inputContainer, s.locationSearch)}>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                // The menu's typeahead and arrow keys would take the letters; keep them in the field.
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Search by your city"
                aria-label="Search by your city"
                className={searchField.input}
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className={searchField.clearButton}
                  aria-label="Clear city search"
                >
                  <CloseIcon />
                </button>
              ) : (
                <div className={searchField.inputPrefix}>
                  <SearchIcon />
                </div>
              )}
            </div>
            <Menu.Item
              className={clsx(sortMenu.option, s.locationOption, !picked && sortMenu.optionActive)}
              onClick={() => onPick([])}
            >
              <span className={s.locationCheck} aria-hidden>
                {!picked && <CheckMark />}
              </span>
              Anywhere
              <span className={s.locationCount}>{cities.reduce((n, c) => n + c.count, 0)}</span>
            </Menu.Item>
            <div className={s.locationSep} role="separator" />
            {q && !shown.length && <p className={s.locationNone}>No events in {query.trim()} yet</p>}
            {shown.map(({ name, count }) => {
              const on = selected.includes(name);
              return (
                <Menu.CheckboxItem
                  key={name}
                  checked={on}
                  closeOnClick={false}
                  onCheckedChange={(next) =>
                    onPick(next ? [...selected, name] : selected.filter((v) => v !== name))
                  }
                  className={clsx(sortMenu.option, s.locationOption, on && sortMenu.optionActive)}
                >
                  <span className={clsx(s.locationCheck, s.locationBox, on && s.locationBoxOn)} aria-hidden>
                    {on && <CheckMark />}
                  </span>
                  {name}
                  <span className={s.locationCount}>{count}</span>
                </Menu.CheckboxItem>
              );
            })}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function CheckMark() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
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
            {/* Only hosts found in the directory have a picture (the drawer's resolveHost). */}
            {detail.hosts
              .map((h) => resolveHost(h))
              .filter((m) => m !== null)
              .slice(0, 2)
              .map((m, i) => (
                <img
                  key={i}
                  src={m.image}
                  alt=""
                  width={16}
                  height={16}
                  className={clsx(m.dark && s.hostOnDark, m.kind === 'member' && s.hostMember)}
                />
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
