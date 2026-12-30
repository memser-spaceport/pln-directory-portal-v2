'use client';

import clsx from 'clsx';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useEventsAnalytics, type EmbedDetails } from '@/analytics/events.analytics';
import { ArrowUpRightIcon } from '@/components/icons';
import { FilterStoreUrlSync } from '@/components/common/filters/FilterStoreUrlSync';
import { MobileFilterWrapper } from '@/components/common/filters/MobileFilterWrapper';
import { toast } from '@/components/core/ToastContainer';
import DashboardPagesLayout from '@/components/core/dashboard-pages-layout/DashboardPagesLayout';
import type { EventGoingNotice } from '@/components/page/events/EventDrawer/EventDrawerView';
import { DrawerCoverProvider } from '@/components/page/events/EventDrawer/DrawerCover';
import { eventGoingToastText } from '@/components/page/events/EventDrawer/toast';
import { encodeFilterValues } from '@/services/filters';
import { useIsBelowTabletLandscape } from '@/hooks/useIsBelowTabletLandscape';
import { useAllEventsFilterStore } from '@/services/events/all-events-filters.store';
import {
  EVENTS_EMBED_PATH,
  FILTER_PARAMS,
  MONTH_PARAM,
  RECENT_PAST_COUNT,
  WHEN_PARAM,
  WHEN_PAST,
  YEAR_ALL,
  YEAR_PARAM,
  YEAR_RECENT,
  allEventsEventHref,
  appliedChips,
  type FilterParam,
  countAppliedFilters,
  embedQuery,
  facetOptions,
  filterEvents,
  filterValues,
  isFilterParam,
  groupByDay,
  inYear,
  listDay,
  localIso,
  nearYou,
  pastCitySummary,
  sharedZone,
  pastYears,
  readFilters,
  readPastYear,
  readViewParam,
  readYear,
  sortPast,
  topCities,
  viewParamValue,
} from '@/services/events/all-events.filters';
import { RECENT_PAST_INLINE, goingEvents, wentEvents, whoHosts } from '@/services/events/all-events.side';
import type { AllEventsItem, AllEventsResult } from '@/services/events/all-events.types';
import { EventsQueryKeys } from '@/services/events/constants';
import type { ContributorCounts } from '@/services/events/contributors.types';
import { usePrefetchEventDetail } from '@/services/events/hooks/useEventDrawerQueries';
import { useMyPastEventUids } from '@/services/events/hooks/useMyPastEventUids';
import { useMyUpcomingEventUids } from '@/services/events/hooks/useMyUpcomingEventUids';
import { usePastEvents } from '@/services/events/hooks/usePastEvents';
import { useSeenEvents } from '@/services/events/hooks/useSeenEvents';
import { EVENTS_LIST_PATH, PAGE_ROUTES } from '@/utils/constants';
import { HAS_EVENTS_MAP, SHOW_EVENT_CALENDARS } from '@/utils/events-page';

import { EventContributorsSection } from '@/components/page/events/contributors/EventContributorsSection';
import { FocusPills } from '@/components/page/events/focus-areas/FocusPills';
import { FocusPreferProvider } from '@/components/page/events/focus-areas/FocusPreferContext';

import { usePastLinkLanding } from './usePastLinkLanding/usePastLinkLanding';
import { AllEventsFilterRail, AppliedChips, StickyAppliedChips } from './AllEventsFilters';
import { EventsCalendar, type CalendarJump } from './calendar/EventsCalendar';
import { parseMonthKey, type CalMode } from './calendar/weeks';
import { AllEventsHeader } from './AllEventsHeader';
import { CityHeader } from './CityHeader';
import { EmbedModal, embedFrameTitle, embedScopeLine } from './EmbedModal';
import { EVENTS_TOOLBAR_ATTR, EventsToolbar, VIEW_LABEL } from './EventsToolbar';
import { FilterRow } from './FilterRow/FilterRow';
import { ListView } from './ListView';
import { LocationPills } from './LocationPills/LocationPills';
import { EventsMap } from './map/EventsMap';
import { LocationDialog, type LocationDialogFrom } from './LocationDialog';
import { NearYouCard } from './NearYouCard/NearYouCard';
import { CheckGlyph, GoingCard, HostsCard, PinGlyph } from './SideCards/SideCards';
import { SideTiles, type SideTile } from './SideTiles/SideTiles';
import { eventsText, nextGoingText } from './SideTiles/tileText';
import { ShareMenu } from './ShareMenu';
import { SubmissionsMenu } from './SubmissionsMenu';
import { EventsEmpty, EventsError, EventsSkeleton } from './states';
import { SubmitEventLink } from './SubmitEventLink';
import { useStickyHead } from './useStickyHead/useStickyHead';
import { ChipsSaveAsCalendar, ViewHeader } from './ViewHeader/ViewHeader';
import { CalendarModalHost } from '@/components/page/events/calendars/CalendarModal/CalendarModal';
import { hasAnyFilter } from '@/services/events/calendars';
import { BellGlyph, YourCalendarsCard, YourCalendarsCount } from './YourCalendarsCard/YourCalendarsCard';
import { PAGE_MOTION, useFadeOnChange, useGlideOnChange } from './usePageMotion/usePageMotion';
import { ViewIcon, type AllEventsView } from './icons';
import type { EventsWhen } from './WhenSwitch';
import { YearPicker } from './YearPicker';

import s from './AllEventsPage.module.scss';

/** Loaded on the first press (or the hover before it), so the page doesn't ship the drawer to everyone up front. */
const loadEventDrawer = () => import('@/components/page/events/EventDrawer/EventDrawer');
const EventDrawer = dynamic(() => loadEventDrawer().then((m) => m.EventDrawer), { ssr: false });

/** The views this build offers, in switch order. Map only with a Maps key (LAB-3321); without one `?view=map` opens the List. */
export const AVAILABLE_VIEWS: AllEventsView[] = HAS_EVENTS_MAP ? ['list', 'calendar', 'map'] : ['list', 'calendar'];

export interface AllEventsPageProps {
  result: AllEventsResult;
  signedIn: boolean;
  viewerUid: string | null;
  /** The signed-in member's profile city; null when their profile has none; undefined signed out or unknown. */
  memberCity: string | null | undefined;
  /** The server's clock (epoch ms), so the Live pills of the first render match the HTML; then the browser's own. */
  serverNow: number;
  /** The server's day, so the first render matches the HTML; the browser's own day replaces it after hydration. */
  serverTodayIso: string;
  submitHref: string;
  /** What the server read of a link to Past (`pastLandingQuery`); empty or absent for any other address. */
  initialQuery?: string;
  /** A signed-in member gets the Submissions menu (LAB-3823) instead of "Submit an event", the link to the portal. */
  submitInApp?: boolean;
  /**
   * The embed (LAB-3352, `/events/embed`), framed by another site: the view only, with the filters from its address,
   * and "All events on PL Directory ↗" under it. No page header, toolbar, focus area pills, filters, side calendar,
   * Near you or member parts. An event opens its drawer in the embed, signed out (LAB-3392).
   */
  embed?: boolean;
  /** The embed's `details=labos` (LAB-3392): an event opens on LabOS in a new tab instead of in the embed's drawer. */
  detailsOnLabOs?: boolean;
  /** The header's "run by N teams and N people" (LAB-3654); null when they failed to load, absent in the embed. */
  contributors?: ContributorCounts | null;
}

/** Same-origin frames can read their parent's address; another site's frame throws. */
function framedByLabOs(): boolean {
  try {
    return window.parent !== window && window.parent.location.origin === window.location.origin;
  } catch {
    return false;
  }
}

const noopSubscribe = () => () => {};

/** `?month=` as the address has it now. */
const addressMonth = () =>
  typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get(MONTH_PARAM);

/** The Filters bar inside the sticky head, which stays under the site header below 1024px (LAB-3576). */
const EVENTS_FILTERBAR_ATTR = 'data-events-filterbar';

/**
 * Takes the visitor to the top of the list, under the sticky head, when they are past it. The list's scroll margin
 * reads the head's measured resting bottom (`--events-stuck`, useStickyHead).
 */
function backToTop(list: HTMLElement | null) {
  if (!list) return;
  const room = parseFloat(getComputedStyle(list).scrollMarginTop) || 0;
  // At once, for everyone: what is under the bars is another list, and a smooth run would load the photos on its way.
  if (list.getBoundingClientRect().top < room) list.scrollIntoView({ block: 'start', behavior: 'instant' });
}

/** How long a filter must stay still before its change is recorded (the store's former debounce). */
const FILTER_SETTLE_MS = 300;
const EMPTY_ITEMS: AllEventsItem[] = [];

/**
 * The native All Events page (LAB-3247), ported from `prototypes/entries/events-page-redesign`. Every live and upcoming
 * event comes in once from the server, every past one once after the page has loaded (LAB-3418); filters, the city
 * scope, the view and the open event live in the address through `useAllEventsFilterStore`, and everything below is
 * computed from them in the browser.
 */
export function AllEventsPage({
  result,
  signedIn,
  viewerUid,
  memberCity,
  serverNow,
  serverTodayIso,
  submitHref,
  initialQuery = '',
  submitInApp = false,
  embed = false,
  detailsOnLabOs = false,
  contributors = null,
}: AllEventsPageProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const analytics = useEventsAnalytics();
  // The embed reads events signed out, as its drawer does (LAB-3392).
  const prefetchEvent = usePrefetchEventDetail({ anonymous: embed });
  // An embed that sends events to LabOS opens no drawer of its own.
  const embedDrawer = embed && !detailsOnLabOs;
  const todayIso = useSyncExternalStore(
    noopSubscribe,
    () => localIso(new Date()),
    () => serverTodayIso,
  );

  const { params: storeParams, setParam, setAllParams } = useAllEventsFilterStore();
  // The store takes in the address before the first paint of a page the browser renders. The server's HTML is painted
  // well before that, so it, and the render that hydrates it, go by what the server read: a link to Past is Past at once.
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const params = useMemo(
    () => (hydrated ? storeParams : new URLSearchParams(initialQuery)),
    [hydrated, storeParams, initialQuery],
  );
  const filters = useMemo(() => readFilters(params), [params]);
  const filterCount = countAppliedFilters(params);
  // "More filters" counts what the rail holds beyond Focus area and City, whose controls show their own state (LAB-3576).
  const moreFilterCount = countAppliedFilters(params, { quick: false });

  const { data: goingData } = useMyUpcomingEventUids(signedIn);
  const goingUids = useMemo(() => new Set(Array.isArray(goingData) ? goingData : []), [goingData]);

  // The list and its going counts are one cached copy for everyone (five minutes), so a member's own "Yes, I'm going"
  // or "Not going" here would not show on the cards. Each count moves by the viewer's change since the page loaded.
  const [goingAtLoad, setGoingAtLoad] = useState<Set<string> | null>(null);
  if (goingAtLoad === null && Array.isArray(goingData)) setGoingAtLoad(new Set(goingData));
  // The desktop rail (from 1024px). Below that the aside is hidden and phones use the sheet. Closed when the page loads
  // (LAB-3576, reversing LAB-3540 section 0.3): the filter row has the quick filters, the rest is behind "More filters".
  const [railOpen, setRailOpen] = useState(false);

  // `view=schedule`, and the old `view=calendar`, are the Schedule view, `calendar` in the code (LAB-3665).
  const viewParam = readViewParam(params.get('view')) as AllEventsView | null;
  const view: AllEventsView = viewParam && AVAILABLE_VIEWS.includes(viewParam) ? viewParam : 'list';
  // Month from 960px, Week below (LAB-3353; seven Month columns are too narrow under 960). `cal` in the address wins.
  // The server and the first render take Month; a phone switches to Week once mounted.
  const belowMonthWidth = useIsBelowTabletLandscape();
  const calParam = params.get('cal');
  const calMode: CalMode = calParam === 'month' || calParam === 'week' ? calParam : belowMonthWidth ? 'week' : 'month';

  // Past (LAB-3418): List and Map show one or the other. Calendar shows both, and `when` means nothing there: its tab
  // follows the month or week on show, and a press on a tab moves the calendar (LAB-3460).
  const past = params.get(WHEN_PARAM) === WHEN_PAST && view !== 'calendar';
  const [calPast, setCalPast] = useState(false);
  const [calJump, setCalJump] = useState<CalendarJump | null>(null);
  // The calendar's month (`?month=2026-03`, LAB-3460): the address's, until the visitor moves the calendar. Written with
  // replaceState, as in the prototype, so stepping through months adds no Back steps; Back and Forward read it again.
  // Read off the address itself, not the store, which can still hold a previous visit's on the first render. The
  // server's HTML is never the Calendar, so it never reads this. '' is "no month": dropped when the city changes, so the
  // calendar opens on the city's first event, as before LAB-3460.
  const [calMonth, setCalMonth] = useState<string | null>(null);
  const monthParam = view === 'calendar' ? (calMonth !== null ? calMonth || null : addressMonth()) : null;
  const onCalMonthChange = useCallback((key: string) => {
    setCalMonth(key);
    // After the address sync's own write (its timer is set first): a move that also pushes an entry (Week | Month)
    // writes its month on the new entry, and the one before keeps the month it showed, for Back.
    window.setTimeout(() => {
      const url = new URL(window.location.href);
      if (url.searchParams.get(MONTH_PARAM) === key) return;
      url.searchParams.set(MONTH_PARAM, key);
      // `null`, never history.state: Next ignores the address of a write that carries its own state.
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }, 0);
  }, []);
  // An embed asks for past events only when its link says Past.
  const pastQuery = usePastEvents(result.ok && (!embed || past));
  // The events of both lists, each in one tab: in Past from its end, on this page's own clock, else in Live & upcoming.
  const { seen, fromPage, liveUids, endedUids } = useSeenEvents(
    result.ok ? result.items : EMPTY_ITEMS,
    Array.isArray(pastQuery.data) ? pastQuery.data : EMPTY_ITEMS,
    serverNow,
  );
  const liveItems = useMemo(() => {
    const open = seen.filter((item) => !endedUids.has(item.uid));
    if (!goingAtLoad) return open;
    return open.map((item) => {
      const delta = (goingUids.has(item.uid) ? 1 : 0) - (goingAtLoad.has(item.uid) ? 1 : 0);
      return delta && item.goingCount !== null ? { ...item, goingCount: Math.max(0, item.goingCount + delta) } : item;
    });
  }, [seen, endedUids, goingUids, goingAtLoad]);
  const pastItems = useMemo(() => sortPast(seen.filter((item) => endedUids.has(item.uid))), [seen, endedUids]);
  const pastUids = useMemo(() => new Set(pastItems.map((item) => item.uid)), [pastItems]);
  // "Went": the viewer's past events, and those they were going to that have just ended. Asked for once Past is shown,
  // or "Events I'm going to" is on, which Past's count and the Calendar's past days follow, or once the member has
  // unfolded the past above Today on Live & upcoming (LAB-3576), whose cards carry the Went pill too.
  const [pastUnfolded, setPastUnfolded] = useState(false);
  const wentQuery = useMyPastEventUids(signedIn && (past || filters.going || pastUnfolded));
  const wentData = wentQuery.data;
  const wentUids = useMemo(
    () => new Set([...goingUids, ...(Array.isArray(wentData) ? wentData : [])]),
    [goingUids, wentData],
  );

  // The open event lives in the address, so a link to an event lands with its drawer open. The linked event stays
  // marked after its drawer closes, until the member opens another one. The embed keeps it to itself (LAB-3392): its
  // address belongs to another site's page, whose Back button must not step through our drawer, and an embed link
  // never carries an event.
  const [embedOpenUid, setEmbedOpenUid] = useState<string | null>(null);
  const openUid = embed ? embedOpenUid : params.get('event');
  const [touched, setTouched] = useState(false);
  const [keptUid, setKeptUid] = useState<string | null>(null);
  const highlightUid = openUid ?? keptUid;
  // The event a link landed on, kept for the page's life: the calendar opens on its week, even after its drawer closes.
  const [landedUid, setLandedUid] = useState<string | null>(null);

  if (!touched && openUid && openUid !== landedUid) {
    setLandedUid(openUid);
  }

  usePastLinkLanding({ enabled: !embed && !touched && !!pastQuery.data, pastItems });

  // A filter change made by the member (never the address being read on landing) is recorded once that filter has
  // settled for 300ms, each filter on its own timer, so typing a search, a view switch or an opened event never
  // swallows another filter's change. On leaving, pending changes are dropped and the store gets a no-op.
  const analyticsRef = useRef(analytics);
  useEffect(() => {
    analyticsRef.current = analytics;
  });
  const filterTimers = useRef(new Map<FilterParam, number>());
  // Share is by the title at every width. The Embed dialog gives focus back to the button that opened it.
  const shareRef = useRef<HTMLButtonElement>(null);
  const embedOpener = useRef<HTMLButtonElement | null>(null);
  // The share tip: armed by the first filter the visitor applies on this page (from none to one or more), never by a
  // link that lands with filters. `ShareMenu` shows it once per visitor, and only from 1024px (a live media query), so
  // a first filter on a narrow screen shows it once the screen is wide. No filter left disarms it, so Back or Forward to filters never brings it back: only the visitor's next filter does.
  const [shareTipArmed, setShareTipArmed] = useState(false);
  const [locationMenuOpen, setLocationMenuOpen] = useState(false);
  if (shareTipArmed && filterCount === 0) setShareTipArmed(false);
  const filterCountRef = useRef(filterCount);
  useEffect(() => {
    filterCountRef.current = filterCount;
  });
  useEffect(() => {
    const timers = filterTimers.current;
    const store = useAllEventsFilterStore as unknown as {
      setAnalyticsCallback: (cb: (key: string, value: string | undefined, next: URLSearchParams) => void) => void;
    };
    store.setAnalyticsCallback((key, value, next) => {
      if (!isFilterParam(key)) return;
      if (key === 'city') dropMonthOnCityChangeRef.current(next);
      if (filterCountRef.current === 0 && countAppliedFilters(next) > 0) setShareTipArmed(true);
      window.clearTimeout(timers.get(key));
      timers.set(
        key,
        window.setTimeout(() => {
          timers.delete(key);
          analyticsRef.current.onEventsFiltersApplied({ key, values: filterValues(key, value) });
        }, FILTER_SETTLE_MS),
      );
    });
    return () => {
      store.setAnalyticsCallback(() => {});
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  // A city chosen, changed or cleared by the visitor drops the calendar's month (LAB-3460): the calendar opens on the
  // city's first event, else today, as the spec has it. Then the month leaves the address, once the address sync has
  // written the new entry (its timer runs first), so the entry before it keeps its month for Back.
  const scopedCity = filters.city.length === 1 ? filters.city[0] : null;
  const dropMonthOnCityChangeRef = useRef((next: URLSearchParams) => void next);
  useEffect(() => {
    dropMonthOnCityChangeRef.current = (next: URLSearchParams) => {
      const city = readFilters(next).city;
      if ((city.length === 1 ? city[0] : null) !== scopedCity) setCalMonth('');
    };
  });
  useEffect(() => {
    if (calMonth !== '') return;
    const id = window.setTimeout(() => {
      const url = new URL(window.location.href);
      if (!url.searchParams.has(MONTH_PARAM)) return;
      url.searchParams.delete(MONTH_PARAM);
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }, 0);
    return () => window.clearTimeout(id);
  }, [calMonth]);

  // Back and Forward start the address sync afresh: it doesn't write the address it wrote last, so after Past and Back,
  // Past again would leave the address without `when=past`.
  const [popCount, setPopCount] = useState(0);
  // The event in the address this page wrote last.
  const writtenEvent = useRef<string | null>(null);
  const onUrlWrite = useCallback((search: string) => {
    writtenEvent.current = new URLSearchParams(search).get('event');
  }, []);
  useEffect(() => {
    const onPopState = () => {
      writtenEvent.current = null;
      setPopCount((n) => n + 1);
      setCalMonth(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  // So does a link to an event pressed while the page is open, such as a notice in the bell (LAB-3751): Next changes the
  // address with no `popstate`. The page's own writes come through here too, later: those are not links.
  const addressEvent = useSearchParams().get('event');
  useEffect(() => {
    if (embed || !addressEvent || addressEvent === writtenEvent.current) return;
    if (addressEvent === useAllEventsFilterStore.getState().params.get('event')) return;
    if (addressEvent !== new URLSearchParams(window.location.search).get('event')) return;
    writtenEvent.current = null;
    setPopCount((n) => n + 1);
    setCalMonth(null);
  }, [embed, addressEvent]);

  // Landing on `?event=`: bring its card into view once.
  const scrolled = useRef(false);
  // A linked event the page doesn't have yet may be past: Past opens on it once past events come.
  const cardsReady = !!pastQuery.data || seen.some((item) => item.uid === openUid);

  useEffect(() => {
    if (scrolled.current || !openUid || touched || !cardsReady) return;
    scrolled.current = true;
    const id = window.setTimeout(() => {
      // The Week board renders its cards twice (columns, and the phone stack); scroll to the one that shows. A row in a
      // side card (You're going, Near you) is no landing: below 1200px those rows sit above the list (LAB-3576).
      Array.from(document.querySelectorAll<HTMLElement>(`[data-event-uid="${CSS.escape(openUid)}"]`))
        .find((el) => el.offsetParent !== null && !el.closest('[data-side-card]'))
        ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 300);
    return () => window.clearTimeout(id);
  }, [openUid, touched, cardsReady]);

  const visibleLive = useMemo(() => filterEvents(liveItems, filters, goingUids), [liveItems, filters, goingUids]);
  /** What "Save as calendar" starts from (LAB-3666): the filters a calendar keeps. */
  const calendarPrefill = { focus: filters.focus, city: filters.city, host: filters.host, topic: filters.topic };
  // Past's year: kept in the address on the other tab and in Calendar, where it means nothing. With no year Past shows
  // its most recent events ("Most recent", LAB-3540); `year=all` every year.
  const pastYear = past ? readPastYear(params) : YEAR_ALL;
  const year = past ? readYear(params) : null;
  const years = useMemo(() => pastYears(pastItems), [pastItems]);
  // Every past event under the filters and the year: Past's count and the city header's.
  const pastMatching = useMemo(
    () => filterEvents(inYear(pastItems, year), filters, wentUids),
    [pastItems, year, filters, wentUids],
  );
  const visiblePast = useMemo(
    () => (pastYear === YEAR_RECENT ? pastMatching.slice(0, RECENT_PAST_COUNT) : pastMatching),
    [pastYear, pastMatching],
  );
  const visible = past ? visiblePast : visibleLive;
  // Calendar's past days come from the same events, oldest first.
  const visibleCalendar = useMemo(() => [...[...pastMatching].reverse(), ...visibleLive], [pastMatching, visibleLive]);
  // Past events "Most recent" leaves out: the list's foot offers them.
  const pastMore = past ? pastMatching.length - visiblePast.length : 0;
  // Filtered to the events the viewer went to, Past needs to know which they are.
  const wentQueries = signedIn && filters.going ? [pastQuery, wentQuery] : [pastQuery];
  // A query that is switched off has nothing to wait for.
  const pastLoaded = wentQueries.every(
    (query) => query.data !== undefined || (query.fetchStatus === 'idle' && !query.isError),
  );
  const pastFailed = !pastLoaded && wentQueries.some((query) => query.isError && !query.isFetching);
  const pastLoading = !pastLoaded && !pastFailed;
  // Calendar shows the empty state only when nothing matches and nothing is still coming.
  const calendarShown = view === 'calendar' && (visibleCalendar.length > 0 || pastLoading);
  const retryPast = () => wentQueries.filter((query) => query.isError).forEach((query) => void query.refetch());

  // The city header's dates and zone follow the same filtered events as its count.
  const visibleCities = useMemo(() => topCities(visibleLive), [visibleLive]);
  // The rail's options, and its "Events I'm going to" count, come from the events in scope.
  const railEvents = useMemo(() => (past ? inYear(pastItems, year) : liveItems), [past, pastItems, year, liveItems]);
  // The focus area choices follow the tab on show. In Calendar the tab follows the month or week (LAB-3460), so a past
  // one takes every past event, as the Calendar shows every year (LAB-3540 QA). The other facets stay on `railEvents`.
  const focusEvents = useMemo(
    () => (view === 'calendar' && calPast ? pastItems : railEvents),
    [view, calPast, pastItems, railEvents],
  );
  // Past events come after the page: until then the location picker has nothing to count (nor does the Past tab).
  const focusEventsIn = pastQuery.data !== undefined || !(past || (view === 'calendar' && calPast));
  // The pills count the same events as the rail's Focus area options.
  const focusCounts = useMemo(
    () => new Map(facetOptions(focusEvents, 'focus').map((option) => [option.value, option.count])),
    [focusEvents],
  );
  // The location pills and picker (LAB-3576, LAB-3750): the cities of the same events as the focus area pills, without
  // online events, busiest first (the rail's City order).
  const locationOptions = useMemo(
    () =>
      facetOptions(
        focusEvents.filter((item) => item.mode !== 'Virtual'),
        'city',
      ).map(({ value, count }) => ({ value, count })),
    [focusEvents],
  );
  const railGoingUids = past ? wentUids : goingUids;
  const goingCount = signedIn ? railEvents.filter((item) => railGoingUids.has(item.uid)).length : null;

  // List view's own top (Polina's prototype, 2026-11-20; LAB-3374, LAB-3375): Calendar and Map lead with the view
  // itself. In List, a chosen city shows its header. The Near you card (LAB-3540 section 0.1) is under the side
  // calendar, for a signed-in member on Live & upcoming with no city picked; Browse by city and the list heading are gone.
  const listTop = view === 'list';
  const nearShown = signedIn && listTop && !past && !filters.city.length && !!viewerUid && memberCity !== undefined;
  const near = nearShown ? nearYou(liveItems, memberCity) : null;
  // The side column's other cards (LAB-3576), in List only, never in the embed and never filtered. "You're going" on
  // Live & upcoming, "You went" on Past, for a signed-in member.
  const profileHref = viewerUid ? `${PAGE_ROUTES.MEMBERS}/${viewerUid}` : null;
  const myEvents = useMemo(
    () =>
      !signedIn || !profileHref || !listTop || embed
        ? []
        : past
          ? wentEvents(pastItems, wentUids)
          : goingEvents(liveItems, goingUids),
    [signedIn, profileHref, listTop, embed, past, pastItems, wentUids, liveItems, goingUids],
  );
  // Who hosts: every event from a year ago on, past and upcoming. Nothing until past events are in (and nothing if they
  // fail), so it never shows counts from the live events alone.
  const pastIn = !!pastQuery.data;
  const hosts = useMemo(
    () => (listTop && !embed && pastIn ? whoHosts([...liveItems, ...pastItems], todayIso) : []),
    [listTop, embed, pastIn, liveItems, pastItems, todayIso],
  );
  // The bar above the List unfolds the most recent past that matches (LAB-3576): once past events are in.
  const pastInline = listTop && !past && !embed && pastLoaded ? pastMatching.slice(0, RECENT_PAST_INLINE) : undefined;
  // The location dialog (LAB-3394), and which row opened it.
  const [locationFrom, setLocationFrom] = useState<LocationDialogFrom | null>(null);
  const openLocation = (from: LocationDialogFrom) => {
    setLocationFrom(from);
    analytics.onEventsLocationDialogOpened({ from });
  };

  // The calendar opens on the linked event's day, else the chosen city's first event, else today.
  // Read off the page's own events, ended or not, so one that ends while the calendar is open doesn't move it.
  const landed = landedUid ? fromPage.find((item) => item.uid === landedUid) : undefined;
  const cityFirst = scopedCity ? filterEvents(fromPage, filters, goingUids)[0] : undefined;
  const pageAnchorIso = landed ? listDay(landed, todayIso) : cityFirst ? listDay(cityFirst, todayIso) : todayIso;
  // A linked event that comes with past events, after the calendar has opened.
  const landedLate = landedUid && !landed ? seen.find((item) => item.uid === landedUid) : undefined;
  const anchorIso = !landedLate
    ? pageAnchorIso
    : pastUids.has(landedLate.uid)
      ? landedLate.startDay
      : listDay(landedLate, todayIso);

  const prepare = (uid: string) => {
    if (embed && !embedDrawer) return;
    void loadEventDrawer();
    prefetchEvent(uid);
  };
  // Where the drawer opens (P1): on the event, or on who went from a Past card's faces. Not in the address: Back to an
  // event opens it on the event.
  const [drawerOn, setDrawerOn] = useState<'event' | 'attendees'>('event');
  const open = (uid: string, on: 'event' | 'attendees' = 'event') => {
    if (embed && !embedDrawer) {
      window.open(allEventsEventHref(uid), '_blank', 'noopener,noreferrer');
      return;
    }
    setDrawerOn(on);
    setTouched(true);
    setKeptUid(null);
    if (embed) setEmbedOpenUid(uid);
    else setParam('event', uid);
  };
  // LAB-3361: the drawer's previous / next walk the events on show in the List's order (by list day, then start, so
  // an event under way counts from today); the neighbours load ahead. On Past in its own order, newest first; in
  // Calendar the past events, oldest first, then the List's (LAB-3418).
  const sequence = useMemo(() => {
    if (past) return visiblePast.map((item) => item.uid);
    const live = groupByDay(visibleLive, todayIso).flatMap((day) => day.events.map((item) => item.uid));
    return view === 'calendar' ? [...pastMatching.map((item) => item.uid).reverse(), ...live] : live;
  }, [past, view, visiblePast, pastMatching, visibleLive, todayIso]);
  useEffect(() => {
    if (!openUid) return;
    const at = sequence.indexOf(openUid);
    if (at < 0) return;
    [sequence[at - 1], sequence[at + 1]].forEach((uid) => uid && prefetchEvent(uid));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openUid, sequence]);
  const closeDrawer = () => {
    setDrawerOn('event');
    if (!touched) setKeptUid(openUid);
    setTouched(true);
    if (embed) setEmbedOpenUid(null);
    else setParam('event', undefined);
  };
  const onGoing = (eventUid: string) => (notice: EventGoingNotice) => {
    if (viewerUid) {
      queryClient.setQueryData<string[]>([EventsQueryKeys.MY_UPCOMING_EVENT_UIDS, viewerUid], (old) =>
        Array.from(new Set([...(Array.isArray(old) ? old : []), eventUid])),
      );
    }
    toast.success(
      <>
        {eventGoingToastText(notice)}
        {viewerUid && (
          <>
            {' '}
            <Link href={`/members/${viewerUid}`} className={s.toastLink}>
              View profile
            </Link>
          </>
        )}
      </>,
    );
  };

  // The visitor's view switches (LAB-3649): each one fades the new view in. Counted here, not read off the address, so
  // the address catching up on load or Back and Forward fade nothing.
  const [viewSwitches, setViewSwitches] = useState(0);
  const setView = (next: AllEventsView) => {
    if (next === view) return;
    setViewSwitches((n) => n + 1);
    setParam('view', next === 'list' ? undefined : viewParamValue(next));
    analytics.onEventsViewChanged(next === 'calendar' ? { view: next, mode: calMode } : { view: next });
  };
  const when: EventsWhen = (view === 'calendar' ? calPast : past) ? 'past' : 'upcoming';
  // In List the tabs show the address's `when` only: the unfolded past above Today never selects Past.
  const setWhen = (next: EventsWhen) => {
    // In Calendar every press moves it, the tab on show too; only a switch is recorded. With no calendar on show (the
    // empty state) a press moves nothing and records nothing.
    if (view === 'calendar') {
      if (!calendarShown) return;
      setCalJump((j) => ({ to: next === 'past' ? 'past' : 'today', seq: (j?.seq ?? 0) + 1 }));
    }
    if (next === when) return;
    if (view !== 'calendar') setParam(WHEN_PARAM, next === 'past' ? WHEN_PAST : undefined);
    analytics.onEventsWhenChanged({ when: next, view });
  };
  const listRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  // The rail pushes the content over: the content glides there, a little quicker on the way back.
  const captureForRail = useGlideOnChange(
    containerRef,
    railOpen,
    railOpen ? PAGE_MOTION.railOpen : PAGE_MOTION.railClose,
  );
  const toggleRail = (next: boolean) => {
    captureForRail();
    setRailOpen(next);
  };
  // A change of filters, tab or year fades the events in; the drawer and the Map's pins do not.
  useFadeOnChange(mainRef, `${JSON.stringify(filters)}|${past}|${pastYear}`, view !== 'map');
  // A view switch fades the new view in (LAB-3649), the Map too.
  useFadeOnChange(mainRef, String(viewSwitches), true, PAGE_MOTION.viewFade);
  const yearPicked = useRef(false);
  /**
   * `recent` (no `year`), `all` or a year. `events-year-changed` keeps its contract (a year or `all`): "Most recent"
   * records nothing until a new value is approved.
   */
  const setYear = (next: string) => {
    if (next === pastYear) return;
    yearPicked.current = view === 'list';
    setParam(YEAR_PARAM, next === YEAR_RECENT ? undefined : next);
    if (next !== YEAR_RECENT) analytics.onEventsYearChanged({ year: next, view });
  };
  /** "Show all N past events" under the recent list: every year, and the list stays where it is. */
  const showEveryYear = () => {
    setParam(YEAR_PARAM, YEAR_ALL);
    analytics.onEventsYearChanged({ year: YEAR_ALL, view });
  };
  // Another year is another list: it opens at its top. Only a pick does that, not Back, Forward or the Map.
  useLayoutEffect(() => {
    if (!yearPicked.current) return;
    yearPicked.current = false;
    backToTop(listRef.current);
  }, [pastYear]);
  // The sticky head (LAB-3576): its `top`, its drop once it floats, and its resting bottom (`--events-stuck`), under
  // which the date column, the side calendar and the scroll targets sit. It has rows that wrap, so it is measured.
  useStickyHead({
    headRef: controlsRef,
    containerRef,
    tabsSelector: `[${EVENTS_TOOLBAR_ATTR}]`,
    barSelector: `[${EVENTS_FILTERBAR_ATTR}]`,
    stuckClass: s.controlsStuck,
    enabled: result.ok && !embed,
  });
  const setCalMode = (mode: CalMode) => {
    if (mode === calMode) return;
    setParam('cal', mode);
    analytics.onEventsViewChanged({ view: 'calendar', mode });
  };
  const setCity = (city: string | null, from: 'tile' | 'near-you') => {
    setParam('city', city ? encodeFilterValues([city]) : undefined);
    if (city) analytics.onEventsCitySelected({ city, from });
  };
  const setFocus = (codes: string[]) => setParam('focus', codes.length ? encodeFilterValues(codes) : undefined);
  /**
   * A location pill (LAB-3576) or a city in the location picker (LAB-3750): the City filter. A pick that leaves one city
   * is also a city chosen.
   */
  const setCities = (cities: string[]) => {
    setParam('city', cities.length ? encodeFilterValues(cities) : undefined);
    if (cities.length === 1) analytics.onEventsCitySelected({ city: cities[0], from: 'pill' });
  };
  // A signed-in member only, in the sticky bars: the Submissions menu (LAB-3823), or without the LabOS form the link to
  // the portal (LAB-3576).
  const submissions = (className: string) => {
    if (!signedIn) return null;
    if (submitInApp) return <SubmissionsMenu submitHref={submitHref} className={className} />;
    return (
      <SubmitEventLink href={submitHref} className={className} onClick={() => analytics.onSubmitEventButtonClicked()} />
    );
  };
  const onCityPicked = (city: string) => analytics.onEventsCitySelected({ city, from: 'filter' });
  /** Clears the filters only: the view and an open drawer stay. Each filter that was set is recorded as emptied. */
  const clearFilters = () => clearFiltersAnd();
  const clearFiltersAnd = (edit?: (next: URLSearchParams) => void) => {
    const cleared = FILTER_PARAMS.filter((key) => params.has(key));
    const next = new URLSearchParams(params);
    FILTER_PARAMS.forEach((key) => next.delete(key));
    edit?.(next);
    if (cleared.includes('city')) dropMonthOnCityChangeRef.current(next);
    setAllParams(next);
    cleared.forEach((key) => {
      window.clearTimeout(filterTimers.current.get(key));
      filterTimers.current.delete(key);
      analytics.onEventsFiltersApplied({ key, values: [] });
    });
  };

  /** "Show all events" on Past: every filter off and every year (`year=all`), so the press always leads to a list. */
  const showAllPast = () => {
    clearFiltersAnd((next) => next.set(YEAR_PARAM, YEAR_ALL));
    if (pastYear !== YEAR_ALL) analytics.onEventsYearChanged({ year: YEAR_ALL, view });
  };

  // Embed (LAB-3365): the dialog with a preview, the iframe code, Copy link and Copy code. It embeds what the page
  // shows: the view, the calendar mode in use (also when the address has none) and the filters the link carries.
  const [embedOpen, setEmbedOpen] = useState(false);
  // The dialog opens from a Share menu item, which leaves with the menu: focus goes back to Share on close. This runs
  // after the dialog's own return of focus.
  const embedWasOpen = useRef(false);
  const openEmbedFrom = (from: RefObject<HTMLButtonElement | null>) => () => {
    embedOpener.current = from.current;
    setEmbedOpen(true);
  };
  useEffect(() => {
    if (embedOpen) embedWasOpen.current = true;
    else if (embedWasOpen.current) {
      embedWasOpen.current = false;
      embedOpener.current?.focus();
    }
  }, [embedOpen]);
  const embedParams = new URLSearchParams(params);
  if (view === 'list') embedParams.delete('view');
  else embedParams.set('view', view);
  if (view === 'calendar') embedParams.set('cal', calMode);
  else embedParams.delete('cal');
  if (!past) embedParams.delete(WHEN_PARAM);
  // No `year` is "Most recent", in the embed too; `year=all` and a year stay.
  if (!past || pastYear === YEAR_RECENT) embedParams.delete(YEAR_PARAM);
  const embedLinkQuery = embedQuery(embedParams);
  const embedPath = `${EVENTS_EMBED_PATH}${embedLinkQuery ? `?${embedLinkQuery}` : ''}`;
  // Every applied value but "Events I'm going to", which the link does not carry; a scoped city counts too.
  const embedLabels = appliedChips(embedParams, null)
    .filter((chip) => chip.key !== 'going')
    .map((chip) => chip.label);
  // Copy link in the Share menu (LAB-3540 section 3): this view on the full page, with every filter it has. Unlike the
  // embed, it keeps "Events I'm going to" (`going=true`): only a signed-in member can turn it on, and it narrows the
  // list to the reader's own events, so a signed-out reader sees none until they sign in. It drops the open event.
  const shareLink = () => {
    const shared = new URLSearchParams(embedLinkQuery);
    if (filters.going) shared.set('going', 'true');
    if (view === 'calendar' && parseMonthKey(monthParam)) shared.set(MONTH_PARAM, monthParam as string);
    const query = shared.toString();
    return `${window.location.origin}${EVENTS_LIST_PATH}${query ? `?${query}` : ''}`;
  };
  // The Share menu's summary (LAB-3569): the view, and every applied filter in the chips' own words, as the share
  // banner had them.
  const shareFilterLabels = appliedChips(params, null, past).map((chip) => chip.label);
  // The share tip waits while something covers the page (the drawer or a dialog), and for the location picker's menu,
  // whose Escape would dismiss it too. Armed implies a filter is applied.
  const shareTipWanted = shareTipArmed && !openUid && !embedOpen && !locationFrom && !locationMenuOpen;
  const onEmbedCopied = (what: 'link' | 'code', details: EmbedDetails) => {
    const props = { view, filters_count: countAppliedFilters(new URLSearchParams(embedLinkQuery)), details };
    if (what === 'code') analytics.onEventsEmbedCodeCopied(props);
    else analytics.onEventsEmbedLinkCopied(props);
  };

  // One load of the embed, with the host of the site that framed it (its origin comes as the Referer).
  const viewed = useRef(false);
  useEffect(() => {
    if (!embed || viewed.current) return;
    viewed.current = true;
    // The Embed dialog's preview is LabOS framing itself, not a site showing the embed.
    if (framedByLabOs()) return;
    let referrerHost: string | null = null;
    try {
      referrerHost = document.referrer ? new URL(document.referrer).host : null;
    } catch {
      referrerHost = null;
    }
    // From the address: the store only takes it in after the first render.
    const opened = readViewParam(new URLSearchParams(window.location.search).get('view')) as AllEventsView | null;
    analytics.onEventsEmbedViewed({
      view: opened && AVAILABLE_VIEWS.includes(opened) ? opened : 'list',
      referrer_host: referrerHost,
      details: detailsOnLabOs ? 'labos' : 'embed',
    });
    // Once per load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The view's icon says what the pill is, with no "View:" before it (LAB-3823).
  const viewOptions = AVAILABLE_VIEWS.map((v) => ({
    value: v,
    label: (
      <span className={s.mobileViewLabel}>
        <ViewIcon view={v} />
        {VIEW_LABEL[v]}
      </span>
    ),
  }));

  /**
   * The side cards (LAB-3576): You're going (You went on Past), Your calendars (calendars on, LAB-3666) and Near you.
   * From 1200px they are cards in the side column, with Who hosts last; below it their content is in the tiles above the
   * list (`inTile`, LAB-3823).
   */
  const goingCard = (inTile: boolean) =>
    profileHref && (
      <GoingCard
        events={myEvents}
        past={past}
        profileHref={profileHref}
        onOpen={(uid) => {
          analytics.onEventsSideCardClicked({ card: 'going', action: 'event' });
          open(uid);
        }}
        onPrepare={prepare}
        onProfile={() => analytics.onEventsSideCardClicked({ card: 'going', action: 'profile' })}
        inTile={inTile}
      />
    );
  const calendarsShown = SHOW_EVENT_CALENDARS && !embed;
  const calendarsCard = (inTile: boolean) =>
    calendarsShown && (
      <YourCalendarsCard
        signedIn={signedIn}
        liveItems={liveItems}
        todayIso={todayIso}
        cities={filters.city}
        onPickCity={(city) => setParam('city', encodeFilterValues([city]))}
        inTile={inTile}
      />
    );
  const nearCity = near?.city ?? memberCity ?? null;
  const nearCard = (inTile: boolean) =>
    nearShown && (
      <NearYouCard
        city={nearCity}
        events={near?.events ?? []}
        onOpen={open}
        onPrepare={prepare}
        onSeeAll={(city) => setCity(city, 'near-you')}
        onLocation={openLocation}
        profileHref={`${PAGE_ROUTES.MEMBERS}/${viewerUid}`}
        inTile={inTile}
      />
    );
  const sideColumn = (
    <>
      {goingCard(false)}
      {calendarsCard(false)}
      {nearCard(false)}
      <HostsCard
        hosts={hosts}
        onPickHost={(host) => {
          analytics.onEventsSideCardClicked({ card: 'hosts', action: 'host' });
          setParam('host', encodeFilterValues([host]));
        }}
        onContributors={() => analytics.onEventsSideCardClicked({ card: 'hosts', action: 'contributors' })}
        onHostProfile={(kind) => analytics.onEventHostLinkClicked({ surface: 'who-hosts', kind })}
      />
    </>
  );
  const chipsSave = SHOW_EVENT_CALENDARS && hasAnyFilter(calendarPrefill) && (
    <ChipsSaveAsCalendar prefill={calendarPrefill} signedIn={signedIn} />
  );
  const tiles: SideTile[] = [];
  if (profileHref && myEvents.length) {
    tiles.push({
      id: 'going',
      glyph: <CheckGlyph />,
      label: past ? 'You went' : "You're going",
      value: past ? eventsText(myEvents.length) : nextGoingText(myEvents, todayIso),
      body: goingCard(true),
    });
  }
  if (calendarsShown) {
    tiles.push({
      id: 'calendars',
      glyph: <BellGlyph />,
      label: 'Calendars',
      value: <YourCalendarsCount signedIn={signedIn} />,
      body: calendarsCard(true),
    });
  }
  if (nearShown) {
    tiles.push({
      id: 'near-you',
      glyph: <PinGlyph />,
      label: 'Near you',
      value: nearCity ? eventsText(near?.total ?? 0) : 'Set city',
      body: nearCard(true),
    });
  }

  // The view itself: the page puts it under its toolbar, the embed shows it alone.
  const viewBody =
    past && pastFailed ? (
      <EventsError onRetry={retryPast} />
    ) : past && pastLoading ? (
      <EventsSkeleton />
    ) : view === 'map' ? (
      visible.length === 0 ? (
        <EventsEmpty past={past} onClear={past ? showAllPast : clearFilters} />
      ) : (
        <EventsMap
          events={visible}
          pastAsOf={past ? todayIso : undefined}
          goingUids={past ? wentUids : goingUids}
          highlightUid={highlightUid}
          onOpen={open}
          onPrepare={prepare}
        />
      )
    ) : view === 'calendar' ? (
      !calendarShown ? (
        <EventsEmpty onClear={clearFilters} />
      ) : (
        <EventsCalendar
          key={`${pageAnchorIso}:${scopedCity ?? ''}`}
          events={visibleCalendar}
          todayIso={todayIso}
          anchorIso={anchorIso}
          mode={calMode}
          onModeChange={setCalMode}
          goingUids={wentUids}
          pastUids={pastUids}
          highlightUid={highlightUid}
          onOpen={open}
          onPrepare={prepare}
          initialMonth={monthParam}
          onMonthChange={onCalMonthChange}
          jump={calJump}
          onPeriodChange={setCalPast}
        />
      )
    ) : (
      <ListView
        events={visible}
        past={past}
        todayIso={todayIso}
        goingUids={past ? wentUids : goingUids}
        liveUids={liveUids}
        highlightUid={highlightUid}
        onOpen={open}
        onPrepare={prepare}
        // Who went needs a signed-in member, and the embed never opens it (LAB-3392): there the faces stay the card's.
        onOpenPeople={past && signedIn && !embed ? (uid) => open(uid, 'attendees') : undefined}
        onClear={past ? showAllPast : clearFilters}
        calendar={!embed}
        wentUids={wentUids}
        aside={sideColumn}
        asideInline={<SideTiles tiles={tiles} onOpenTile={(card) => analytics.onEventsSideTileOpened({ card })} />}
        pastInline={pastInline}
        pastTotal={pastMatching.length}
        onPastUnfold={(count) => {
          setPastUnfolded(true);
          analytics.onEventsPastUnfolded({ count });
        }}
        foot={
          pastMore > 0 ? (
            <div className={s.listMore}>
              <button type="button" className={s.listMoreBtn} onClick={showEveryYear}>
                Show all {pastMatching.length} past events
              </button>
            </div>
          ) : undefined
        }
      />
    );

  // Calendars on (LAB-3663): focus areas and cities picked show the view's header, except one city alone, which keeps
  // its city header.
  const viewShown =
    SHOW_EVENT_CALENDARS && filters.focus.length + filters.city.length > 0 && !(scopedCity && !filters.focus.length);
  // A chosen city keeps its header, once its events are known.
  const listBands =
    !listTop || (past && ((!scopedCity && !viewShown) || !pastLoaded)) ? null : viewShown ? (
      <div className={s.listBands}>
        <ViewHeader
          view={{ focus: filters.focus, city: filters.city }}
          events={past ? pastMatching : visible}
          pastAsOf={past ? todayIso : undefined}
          prefill={calendarPrefill}
          signedIn={signedIn}
          onBack={() => {
            setParam('focus', undefined);
            setParam('city', undefined);
          }}
        />
      </div>
    ) : scopedCity ? (
      <div className={s.listBands}>
        <CityHeader
          city={scopedCity}
          summary={
            past
              ? pastCitySummary(scopedCity, pastMatching)
              : visibleCities.find((c) => c.city.toLowerCase() === scopedCity.toLowerCase())
          }
          eventCount={past ? pastMatching.length : visible.length}
          zone={sharedZone(past ? pastMatching : visible)}
          pastAsOf={past ? todayIso : undefined}
          onBack={() => setCity(null, 'tile')}
        />
      </div>
    ) : null;

  const shareMenu = { getLink: shareLink, viewLabel: `${VIEW_LABEL[view]} view`, filterLabels: shareFilterLabels };
  const content = (
    <div className={s.page}>
      <div className={s.container} ref={containerRef}>
        <AllEventsHeader
          contributors={contributors}
          share={
            result.ok ? (
              <ShareMenu
                {...shareMenu}
                onEmbed={openEmbedFrom(shareRef)}
                triggerRef={shareRef}
                tipWanted={shareTipWanted}
              />
            ) : undefined
          }
        />

        {!result.ok ? (
          <div className={s.layout}>
            <EventsError onRetry={() => router.refresh()} />
          </div>
        ) : (
          <>
            {/* The toolbar sits right under the header (Polina, 2026-11-20): the city bands belong to List view, so a view
                switch changes only what is under it and the switch never moves under the pointer. The sticky head
                (LAB-3576): the toolbar and the filter row (LAB-3750), or below 1024px the Filters bar and both pill rows,
                stay in view as one block; below 1024px the pill rows sit above the Filters bar and slide away while the
                visitor scrolls down. */}
            <div className={s.controls} ref={controlsRef} data-testid="events-sticky-controls">
              <EventsToolbar
                count={visibleLive.length}
                when={when}
                pastCount={pastLoaded ? pastMatching.length : null}
                onWhenChange={setWhen}
                yearPicker={
                  past && pastQuery.data ? <YearPicker years={years} year={pastYear} onChange={setYear} /> : null
                }
                views={AVAILABLE_VIEWS}
                view={view}
                onViewChange={setView}
                submit={submissions(s.toolbarSubmit)}
              />

              {/* Phones and tablets: the directory's Filters pill and bottom sheet (it hides itself from 1024px), then
                  Submissions. Its count follows "More filters". */}
              <div className={s.mobileFilters} {...{ [EVENTS_FILTERBAR_ATTR]: '' }}>
                <div className={s.mobileBar}>
                  <MobileFilterWrapper
                    filterCount={moreFilterCount}
                    currentSort={view}
                    sortOptions={viewOptions}
                    onSortChange={(v) => setView(v as AllEventsView)}
                    onClearFilters={clearFilters}
                    renderFilter={(onClose) => (
                      <AllEventsFilterRail
                        events={railEvents}
                        focusEvents={focusEvents}
                        goingCount={goingCount}
                        past={past}
                        onClose={onClose}
                        onClear={clearFilters}
                        onCityPicked={onCityPicked}
                      />
                    )}
                  />
                </div>
                {submissions(s.mobileSubmit)}
              </div>

              <FilterRow
                locationOptions={locationOptions}
                locationTotal={focusEventsIn ? focusEvents.length : null}
                cities={filters.city}
                onCitiesChange={setCities}
                onLocationOpenChange={setLocationMenuOpen}
                focusCounts={focusCounts}
                focus={filters.focus}
                onFocusChange={setFocus}
                moreFilterCount={moreFilterCount}
                railOpen={railOpen}
                onToggleRail={() => toggleRail(!railOpen)}
              />

              {/* Below 1024px, in the filter row's place. */}
              <div className={s.pillRows}>
                {/* The focus area pills (LAB-3540 section 1): the Focus area filter, in every view, all four (LAB-3550). */}
                <FocusPills counts={focusCounts} selected={filters.focus} onChange={setFocus} />
                {/* The location pills (LAB-3576): the City filter. */}
                <LocationPills options={locationOptions} selected={filters.city} onChange={setCities} />
              </div>

              {/* Below 1024px, last in the head: it stays with the Filters bar when the pills slide away (LAB-3823). */}
              <StickyAppliedChips
                params={params}
                past={past}
                count={when === 'past' ? (pastLoaded ? pastMatching.length : null) : visibleLive.length}
                onClear={clearFilters}
                onEmptied={() => mainRef.current?.focus({ preventScroll: true })}
                extra={chipsSave}
              />
            </div>

            {/* The applied filters from 1024px, while the rail is closed (LAB-3576, LAB-3750). */}
            <AppliedChips params={params} railOpen={railOpen} past={past} onClear={clearFilters} extra={chipsSave} />

            <div className={s.layout} ref={listRef}>
              {/* Takes the focus when the last filter chip leaves the sticky head, as the Teams list does. */}
              <div className={s.main} ref={mainRef} tabIndex={-1} role="group" aria-label="Events list">
                {listBands}
                {viewBody}
                {/* Event contributors (LAB-3646): two tiles under the List, each opening a tab of /events/contributors.
                    Not in Calendar or Map, as the prototype; this content is never the embed's. */}
                {view === 'list' && <EventContributorsSection />}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );

  // The embed (LAB-3352, Polina's design): the view alone, then "All events on PL Directory ↗" to the same view and
  // filters on the full page, in a new tab. No header, Near you, Browse by city, toolbar or filters: the person
  // embedding it chose the view and filters. An event opens its drawer here, signed out (LAB-3392), or with
  // `details=labos` opens LabOS in a new tab.
  if (embed) {
    // The full page opens on the same month as the embed's calendar, once its visitor has moved it.
    const footParams = new URLSearchParams(embedQuery(params));
    if (parseMonthKey(monthParam)) footParams.set(MONTH_PARAM, monthParam as string);
    const query = footParams.toString();
    return (
      <FocusPreferProvider value={filters.focus}>
        <FilterStoreUrlSync key={popCount} store={useAllEventsFilterStore} strategy="history" />
        <div className={s.embedPage}>
          {result.ok ? viewBody : <EventsError onRetry={() => router.refresh()} />}
          <a
            className={clsx(s.textLink, s.embedFoot)}
            href={`${EVENTS_LIST_PATH}${query ? `?${query}` : ''}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            All events on PL Directory <ArrowUpRightIcon width={14} height={14} />
          </a>
        </div>
        {embedDrawer && (
          <DrawerCoverProvider value>
            <EventDrawer
              embed
              eventUid={openUid}
              source="embed"
              onClose={closeDrawer}
              sequence={sequence}
              onNavigate={open}
            />
          </DrawerCoverProvider>
        )}
      </FocusPreferProvider>
    );
  }

  return (
    <FocusPreferProvider value={filters.focus}>
      <FilterStoreUrlSync key={popCount} store={useAllEventsFilterStore} strategy="history" onUrlWrite={onUrlWrite} />
      <div className={s.shell}>
        <DashboardPagesLayout
          filters={
            railOpen && result.ok ? (
              <div id="events-filters" className={s.railWrap}>
                <AllEventsFilterRail
                  events={railEvents}
                  focusEvents={focusEvents}
                  goingCount={goingCount}
                  past={past}
                  onHide={() => toggleRail(false)}
                  onClear={clearFilters}
                  onCityPicked={onCityPicked}
                />
              </div>
            ) : null
          }
          content={content}
        />
      </div>
      {/* LAB-3540 section 4: the drawer's thumbnail is the generated cover for an event with no picture, here only. */}
      <DrawerCoverProvider value>
        <EventDrawer
          eventUid={openUid}
          source="all-events"
          initialStep={drawerOn === 'attendees' ? 'attendees' : undefined}
          onClose={closeDrawer}
          onGoing={openUid ? onGoing(openUid) : undefined}
          sequence={sequence}
          onNavigate={open}
        />
      </DrawerCoverProvider>
      <EmbedModal
        isOpen={embedOpen}
        onClose={() => setEmbedOpen(false)}
        link={typeof window === 'undefined' ? embedPath : `${window.location.origin}${embedPath}`}
        previewSrc={embedPath}
        scope={embedScopeLine(view, calMode, embedLabels, past)}
        frameTitle={embedFrameTitle(embedLabels)}
        onCopied={onEmbedCopied}
      />
      {SHOW_EVENT_CALENDARS && <CalendarModalHost items={liveItems} todayIso={todayIso} />}
      {locationFrom && viewerUid && (
        <LocationDialog
          viewerUid={viewerUid}
          from={locationFrom}
          onClose={() => setLocationFrom(null)}
          onSaved={(from) => analytics.onEventsLocationSaved({ from })}
        />
      )}
    </FocusPreferProvider>
  );
}
