'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type CSSProperties, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { filterCounts, useEventCalendarsAnalytics } from '@/analytics/event-calendars.analytics';
import { useEventsAnalytics, type EmbedDetails } from '@/analytics/events.analytics';
import { Button } from '@/components/common/Button';
import { toast } from '@/components/core/ToastContainer';
import { LockIcon } from '@/components/icons';
import type { EventGoingNotice } from '@/components/page/events/EventDrawer/EventDrawerView';
import { DrawerCoverProvider } from '@/components/page/events/EventDrawer/DrawerCover';
import { eventGoingToastText } from '@/components/page/events/EventDrawer/toast';
import { EmbedModal, embedFrameTitle } from '@/components/page/events/all-events/EmbedModal';
import { ListView } from '@/components/page/events/all-events/ListView';
import { ShareMenu } from '@/components/page/events/all-events/ShareMenu';
import { EventsError, EventsSkeleton } from '@/components/page/events/all-events/states';
import { WhenSwitch, type EventsWhen } from '@/components/page/events/all-events/WhenSwitch';
import pageStyles from '@/components/page/events/all-events/AllEventsPage.module.scss';
import { FocusPreferProvider } from '@/components/page/events/focus-areas/FocusPreferContext';
import {
  CalendarModalHost,
  DeleteCalendarConfirm,
} from '@/components/page/events/calendars/CalendarModal/CalendarModal';
import {
  appliedChips,
  EVENTS_EMBED_PATH,
  WHEN_PARAM,
  WHEN_PAST,
  groupByDay,
  localIso,
  sortPast,
} from '@/services/events/all-events.filters';
import type { AllEventsItem, AllEventsResult } from '@/services/events/all-events.types';
import { EVENT_CALENDARS_PATH, customCalendarHref, focusAreaCalendarHref } from '@/services/events/calendar-routes';
import { useCalendarModalStore } from '@/services/events/calendar-modal.store';
import {
  FOCUS_DESCRIPTIONS,
  NO_FILTERS,
  calendarEvents,
  calendarNameIsPublic,
  calendarTexts,
  calendarUpcoming,
  filtersSummary,
  visibilityLabel,
} from '@/services/events/calendars';
import type { CalendarFilters, EventCalendar } from '@/services/events/calendars.types';
import { EventsQueryKeys } from '@/services/events/constants';
import { FOCUS_AREA_COVERS, focusAreaName } from '@/services/events/focus-areas';
import { useEventCalendar } from '@/services/events/hooks/useEventCalendars';
import { usePrefetchEventDetail } from '@/services/events/hooks/useEventDrawerQueries';
import { useMyPastEventUids } from '@/services/events/hooks/useMyPastEventUids';
import { useMyUpcomingEventUids } from '@/services/events/hooks/useMyUpcomingEventUids';
import { usePastEvents } from '@/services/events/hooks/usePastEvents';
import { useSeenEvents } from '@/services/events/hooks/useSeenEvents';
import { encodeFilterValues } from '@/services/filters';
import { EVENTS_LIST_PATH } from '@/utils/constants';

import { EventCover } from '@/components/page/events/EventCover/EventCover';
import { formatNextDay } from '../calendarArt';
import { useCalendarNotifications } from '../CalendarNotificationsContext';
import { CalendarHeader } from '../CalendarHeader/CalendarHeader';
import { CalendarFollowButton } from '../FollowButton/CalendarFollowButton';
import s from './CalendarPage.module.scss';

const loadEventDrawer = () => import('@/components/page/events/EventDrawer/EventDrawer');
const EventDrawer = dynamic(() => loadEventDrawer().then((m) => m.EventDrawer), { ssr: false });

const noopSubscribe = () => () => {};
const EMPTY_ITEMS: AllEventsItem[] = [];

/** What the page is a calendar of: one focus area, or a member's custom calendar as the viewer may see it. */
export type CalendarSubject = { type: 'focus'; code: string } | { type: 'custom'; calendar: EventCalendar };

/**
 * The embed of a calendar (LAB-3667): All Events' embed link with the calendar's focus areas, cities, hosts and topics,
 * in the List, on the tab on show. The same parameters All Events' own embed writes.
 */
export function calendarEmbedPath(filters: CalendarFilters, past: boolean): string {
  const params = new URLSearchParams();
  (['focus', 'city', 'host', 'topic'] as const).forEach((key) => {
    if (filters[key].length) params.set(key, encodeFilterValues(filters[key]));
  });
  if (past) params.set(WHEN_PARAM, WHEN_PAST);
  const query = params.toString();
  return `${EVENTS_EMBED_PATH}${query ? `?${query}` : ''}`;
}

/**
 * A calendar's own page (LAB-3667), one for a focus area and a custom calendar: the prototype's calendar page shell
 * (events-page-redesign, 2026-12-14). The global nav stays; the All Events filter rail, pill rows, side pane and
 * contributors don't. The header card, then Live & upcoming | Past and the events the calendar's filters match, in All
 * Events' own List, from the same live and past events. An event opens the event drawer.
 *
 * Actions: a focus area is followed; another member's shared calendar is followed; the owner edits or deletes theirs,
 * and subscribes to it too unless calendars do not notify (LAB-3751).
 * Share copies the page's link or opens the Embed dialog with the calendar's filters. A Private calendar has none: only
 * its owner can open it (LAB-3679). The page reads the cached calendar, so Share comes and goes with an edit.
 */
export function CalendarPage({
  subject,
  result,
  signedIn,
  viewerUid,
  serverNow,
  serverTodayIso,
  initialPast = false,
}: {
  subject: CalendarSubject;
  result: AllEventsResult;
  signedIn: boolean;
  viewerUid: string | null;
  /** The server's clock and day, so the first render matches the HTML. */
  serverNow: number;
  serverTodayIso: string;
  /** The address said Past (`when=past`). */
  initialPast?: boolean;
}) {
  const router = useRouter();
  const notifications = useCalendarNotifications();
  const texts = calendarTexts(notifications);
  const queryClient = useQueryClient();
  const analytics = useEventCalendarsAnalytics();
  const eventsAnalytics = useEventsAnalytics();
  const prefetchEvent = usePrefetchEventDetail();
  const openEdit = useCalendarModalStore((state) => state.openEdit);
  const todayIso = useSyncExternalStore(
    noopSubscribe,
    () => localIso(new Date()),
    () => serverTodayIso,
  );

  // The custom calendar as the server read it, then as the viewer's cache has it (an edit shows at once).
  const { data: fresh } = useEventCalendar(subject.type === 'custom' ? subject.calendar.uid : null);
  const calendar = subject.type === 'custom' ? (fresh ?? subject.calendar) : null;
  const pageType = subject.type === 'focus' ? 'focus' : 'custom';
  const focusCode = subject.type === 'focus' ? subject.code : null;
  const filters: CalendarFilters = useMemo(
    () => calendar?.filters ?? { ...NO_FILTERS, focus: focusCode ? [focusCode] : [] },
    [calendar, focusCode],
  );
  const title = focusCode ? focusAreaName(focusCode) : (calendar as EventCalendar).name;
  const pageHref = focusCode ? focusAreaCalendarHref(focusCode) : customCalendarHref((calendar as EventCalendar).uid);

  const [past, setPast] = useState(initialPast);
  const when: EventsWhen = past ? 'past' : 'upcoming';
  const setWhen = (next: EventsWhen) => {
    if (next === when) return;
    setPast(next === 'past');
    // The tab is in the address, so a reload or a shared link opens on it; no Back step.
    const url = new URL(window.location.href);
    if (next === 'past') url.searchParams.set(WHEN_PARAM, WHEN_PAST);
    else url.searchParams.delete(WHEN_PARAM);
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  };

  // The same live and past events as All Events, each in one tab by this page's own clock.
  const pastQuery = usePastEvents(result.ok);
  const { seen, liveUids, endedUids } = useSeenEvents(
    result.ok ? result.items : EMPTY_ITEMS,
    Array.isArray(pastQuery.data) ? pastQuery.data : EMPTY_ITEMS,
    serverNow,
  );
  const liveItems = useMemo(() => seen.filter((item) => !endedUids.has(item.uid)), [seen, endedUids]);
  const pastItems = useMemo(() => sortPast(seen.filter((item) => endedUids.has(item.uid))), [seen, endedUids]);
  const live = useMemo(() => calendarEvents(liveItems, filters), [liveItems, filters]);
  const gone = useMemo(() => calendarEvents(pastItems, filters), [pastItems, filters]);
  const { count, nextDay } = calendarUpcoming(liveItems, filters, todayIso);
  const pastLoaded = pastQuery.data !== undefined;
  const pastFailed = !pastLoaded && pastQuery.isError && !pastQuery.isFetching;

  const { data: goingData } = useMyUpcomingEventUids(signedIn);
  const goingUids = useMemo(() => new Set(Array.isArray(goingData) ? goingData : []), [goingData]);
  const { data: wentData } = useMyPastEventUids(signedIn && past);
  const wentUids = useMemo(
    () => new Set([...Array.from(goingUids), ...(Array.isArray(wentData) ? wentData : [])]),
    [goingUids, wentData],
  );

  const viewed = useRef(false);
  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    analytics.onCalendarViewed({
      type: pageType,
      signed_in: signedIn,
      visibility: calendar?.visibility ?? null,
      is_owner: !!calendar?.isOwner,
    });
    // Once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The event drawer, as on All Events: not in the address here.
  const [openUid, setOpenUid] = useState<string | null>(null);
  const prepare = (uid: string) => {
    void loadEventDrawer();
    prefetchEvent(uid);
  };
  const open = (uid: string) => setOpenUid(uid);
  const sequence = useMemo(
    () =>
      past
        ? gone.map((item) => item.uid)
        : groupByDay(live, todayIso).flatMap((day) => day.events.map((item) => item.uid)),
    [past, gone, live, todayIso],
  );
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
            <Link href={`/members/${viewerUid}`} className={pageStyles.toastLink}>
              View profile
            </Link>
          </>
        )}
      </>,
    );
  };

  // Share: the page's link, or the embed of its filters.
  const [embedOpen, setEmbedOpen] = useState(false);
  const embedPath = calendarEmbedPath(filters, past);
  // The embed's title and scope line go into another site's code: they name the calendar only when its metadata does
  // (a focus area, or a calendar open to anyone with the link), else they list its filters as All Events' embed does.
  const embedLabels =
    !calendar || calendarNameIsPublic(calendar)
      ? [title]
      : appliedChips(new URLSearchParams(calendarEmbedPath(filters, false).split('?')[1]), null).map((c) => c.label);
  const onEmbedCopied = (what: 'link' | 'code', details: EmbedDetails) => {
    const props = {
      view: 'list' as const,
      filters_count: Object.values(filterCounts(filters)).reduce((a, b) => a + b, 0),
      details,
    };
    if (what === 'code') eventsAnalytics.onEventsEmbedCodeCopied(props);
    else eventsAnalytics.onEventsEmbedLinkCopied(props);
  };

  // The owner's Delete (and the modal's "Delete calendar"): LAB-3666's confirm, then back to the Calendars page.
  const [confirming, setConfirming] = useState(false);
  const onDeleted = () => router.push(EVENT_CALENDARS_PATH);

  const kicker = focusCode ? (
    'Focus area'
  ) : calendar?.isOwner ? (
    <>
      {calendar.visibility === 'PRIVATE' && <LockIcon width={12} height={12} aria-hidden />}
      Your calendar · {visibilityLabel(calendar.visibility)}
    </>
  ) : (
    `Shared calendar${calendar?.owner ? ` · by ${calendar.owner.name}` : ''}`
  );

  const art =
    filters.focus.length === 1 ? (
      <EventCover
        seed={focusCode ?? (calendar as EventCalendar).uid}
        colors={FOCUS_AREA_COVERS[filters.focus[0]]}
        className={s.art}
      />
    ) : (
      <EventCover seed={(calendar as EventCalendar).uid} className={s.art} />
    );

  const unknown = notifications === 'unknown';
  const canSubscribe = !calendar?.isOwner || unknown || notifications.inApp;
  // An owner's calendar is in Your calendars whether they subscribe or not, so the neutral note is not for them.
  const showNote = canSubscribe && !(calendar?.isOwner && unknown);
  const actions = (
    <>
      {focusCode && (
        <CalendarFollowButton
          target={{ type: 'FOCUS_AREA', value: focusCode }}
          name={title}
          signedIn={signedIn}
          source="calendar-page"
        />
      )}
      {calendar && canSubscribe && (
        <CalendarFollowButton
          target={{ type: 'EVENT_CALENDAR', value: calendar.uid }}
          calendar={calendar}
          name={title}
          signedIn={signedIn}
          source="calendar-page"
        />
      )}
      {calendar?.isOwner && (
        <>
          <Button style="border" variant="neutral" size="s" onClick={() => openEdit(calendar)}>
            Edit
          </Button>
          <Button style="border" variant="neutral" size="s" onClick={() => setConfirming(true)}>
            Delete
          </Button>
        </>
      )}
      {calendar?.visibility !== 'PRIVATE' && (
        <ShareMenu
          getLink={() => {
            analytics.onCalendarLinkCopied({ type: pageType });
            return `${window.location.origin}${pageHref}`;
          }}
          onEmbed={() => {
            setEmbedOpen(true);
            analytics.onCalendarEmbedOpened({ type: pageType, ...filterCounts(filters) });
          }}
          viewLabel={`${title} page`}
          filterLabels={[]}
          triggerClassName={s.share}
        />
      )}
    </>
  );

  const body =
    past && pastFailed ? (
      <EventsError onRetry={() => void pastQuery.refetch()} />
    ) : past && !pastLoaded ? (
      <EventsSkeleton />
    ) : !(past ? gone : live).length ? (
      // Not All Events' "No … events match / Try another search or filter": a calendar's page has neither.
      <div className={pageStyles.empty} data-testid="calendar-empty">
        <p className={pageStyles.emptyTitle}>
          {past ? 'No past events in this calendar.' : 'No upcoming events in this calendar yet.'}
        </p>
        <Link href={EVENTS_LIST_PATH} className={s.seeAll}>
          See all events
        </Link>
      </div>
    ) : (
      <ListView
        events={past ? gone : live}
        past={past}
        todayIso={todayIso}
        goingUids={past ? wentUids : goingUids}
        wentUids={wentUids}
        liveUids={liveUids}
        highlightUid={openUid}
        onOpen={open}
        onPrepare={prepare}
        onClear={() => router.push(EVENTS_LIST_PATH)}
        calendar
      />
    );

  return (
    <FocusPreferProvider value={filters.focus}>
      <div className={pageStyles.page}>
        {/* No sticky head here: the date labels, the side calendar and a picked day rest right under the site header
            (the prototype's calendar page). */}
        <div
          className={pageStyles.container}
          style={{ '--events-stuck': 'var(--app-header-height, 80px)' } as CSSProperties}
        >
          <CalendarHeader
            backHref={EVENTS_LIST_PATH}
            art={art}
            kicker={kicker}
            title={title}
            description={focusCode ? FOCUS_DESCRIPTIONS[focusCode] : calendar?.description}
            meta={[
              calendar ? filtersSummary(filters) : '',
              `${count} live & upcoming${nextDay ? ` · next ${formatNextDay(nextDay)}` : ''}`,
            ]
              .filter(Boolean)
              .join(' · ')}
            note={showNote ? texts.note : undefined}
            actions={actions}
          />
          {!result.ok ? (
            <EventsError onRetry={() => router.refresh()} />
          ) : (
            <>
              <div className={s.tabs}>
                <WhenSwitch
                  when={when}
                  counts={{ upcoming: live.length, past: pastLoaded ? gone.length : null }}
                  onChange={setWhen}
                />
              </div>
              {body}
            </>
          )}
        </div>
      </div>
      <DrawerCoverProvider value>
        <EventDrawer
          eventUid={openUid}
          source="calendar-page"
          onClose={() => setOpenUid(null)}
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
        scope={`${embedLabels.join(' · ')} · ${past ? 'Past events' : 'Live & upcoming events'}`}
        frameTitle={embedFrameTitle(embedLabels)}
        onCopied={onEmbedCopied}
      />
      {calendar?.isOwner && confirming && (
        <DeleteCalendarConfirm calendar={calendar} onClose={() => setConfirming(false)} onDeleted={onDeleted} />
      )}
      {/* Edit opens LAB-3666's calendar modal on this calendar; its "Delete calendar" also leads back to Calendars. */}
      <CalendarModalHost items={liveItems} todayIso={todayIso} onDeleted={onDeleted} />
    </FocusPreferProvider>
  );
}
