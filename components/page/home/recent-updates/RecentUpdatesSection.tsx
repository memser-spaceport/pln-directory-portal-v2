'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import InfiniteScroll from 'react-infinite-scroll-component';
import { stripHtml, usePushNotificationsContext } from '@/providers/PushNotificationsProvider';
import { useFilteredNotifications, useInfiniteNotifications } from '@/services/push-notifications/hooks';
import { starterKitUpdateClick, useAiAppsAnalytics } from '@/analytics/ai-apps.analytics';
import { useNotificationAnalytics } from '@/analytics/notification.analytics';
import { PushNotification } from '@/types/push-notifications.types';
import { EmptyState } from './components/EmptyState/EmptyState';
import { NotificationItem } from '@/components/core/UpdatesPanel/NotificationItem';
import { LoadingIndicator } from './components/LoadingIndicator/LoadingIndicator';
import { NotLoggedInState } from '@/components/core/UpdatesPanel/NotLoggedInState';
import { ViewSwitch, applyView, type UpdatesView } from '@/components/core/UpdatesPanel/ViewSwitch/ViewSwitch';
import { HeaderSearch, matchesQuery } from '@/components/core/UpdatesPanel/HeaderSearch/HeaderSearch';
import s from './RecentUpdatesSection.module.scss';

/**
 * Sanitizes notification title and description by removing HTML markup
 */
function sanitizeNotification(notification: PushNotification): PushNotification {
  return {
    ...notification,
    title: stripHtml(notification.title),
    description: stripHtml(notification.description),
  };
}

interface Props {
  isLoggedIn: boolean;
}

export function RecentUpdatesSection(props: Props) {
  const { isLoggedIn } = props;

  // unreadCount from the provider, NOT from the infinite query: pages[0]'s
  // count is a snapshot from the first fetch, while the provider's is live —
  // it zeroes the moment mark-all runs (from either surface, or another tab).
  const { markAsRead, markAllAsRead, unreadCount } = usePushNotificationsContext();
  const aiAppsAnalytics = useAiAppsAnalytics();
  const analytics = useNotificationAnalytics();
  const loaded = useInfiniteNotifications({ enabled: isLoggedIn });
  const { notifications, isLoading } = loaded;

  // aria-live announcement — this flow's only feedback (no toast/undo by design).
  const [statusMessage, setStatusMessage] = useState('');
  const titleRef = useRef<HTMLHeadingElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  // All / Unread / Read scoping (the inbox prototype's arrangement). Defaults to
  // Unread once the list has loaded — but only when there are any unreads,
  // so an empty Unread tab is never the first thing you see.
  const [view, setView] = useState<UpdatesView>('all');
  const didInitViewRef = useRef(false);

  useEffect(() => {
    if (didInitViewRef.current || isLoading) return;
    didInitViewRef.current = true;
    if (unreadCount > 0) setView('unread');
  }, [isLoading, unreadCount]);

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchFieldRef = useRef<HTMLDivElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);
  const listMouseDownRef = useRef(false);

  // Sanitize notifications to remove HTML markup from title and description
  // TODO: REMOVE MOCK_IRL_GATHERING_NOTIFICATION from the array below when done testing
  const sanitizedNotifications = useMemo(() => notifications.map(sanitizeNotification), [notifications]);
  const isSearching = query.trim().length > 0;

  // Read and search ask the API, which looks through every update. All and Unread show the loaded pages: the API sends
  // unread updates first. An older API can't filter, so there the loaded pages are filtered here, as before (LAB-3838).
  const filtered = useFilteredNotifications({
    enabled: isLoggedIn && loaded.hasApiFilters && (view === 'read' || isSearching),
    view,
    search: query,
  });
  const isApiList = filtered.isActive;
  const { hasNextPage, fetchNextPage, isFetchingNextPage, isFetchNextPageError } = isApiList ? filtered : loaded;

  // Until the API sends read updates, the Read tab shows the loaded ones: "Mark all as read" fills it at once.
  const isShowingApiRows = isApiList && (filtered.notifications.length > 0 || view !== 'read');

  const visibleNotifications = useMemo(
    () =>
      isShowingApiRows
        ? applyView(filtered.notifications.map(sanitizeNotification), view)
        : applyView(sanitizedNotifications, view).filter((n) => matchesQuery(n, query)),
    [isShowingApiRows, filtered.notifications, sanitizedNotifications, view, query],
  );
  const isListPending = isApiList && !filtered.isSettled && visibleNotifications.length === 0;

  // Some rows show, and the request for the others failed.
  const isListIncomplete =
    !isFetchingNextPage && (isFetchNextPageError || (isApiList && filtered.isError && filtered.isSettled));

  useEffect(() => {
    if (searchOpen) searchFieldRef.current?.querySelector('input')?.focus();
  }, [searchOpen]);

  // Once per text, when its number of matches is known.
  const reportedQueryRef = useRef('');
  const isCountKnown = !isApiList || (filtered.isSettled && !filtered.isError);
  const matchCount = isApiList ? filtered.total : visibleNotifications.length;

  useEffect(() => {
    if (!isSearching) reportedQueryRef.current = '';
    if (!isSearching || !isCountKnown || reportedQueryRef.current === query) return;
    reportedQueryRef.current = query;
    analytics.onUpdatesSearchQueried(query, matchCount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, isCountKnown]);

  const handleSearchOpen = useCallback(() => {
    setSearchOpen(true);
    analytics.onUpdatesSearchOpened();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearchChange = useCallback((value: string) => setQuery(value), []);

  const handleSearchBlur = useCallback((e: React.FocusEvent<HTMLDivElement>) => {
    const related = e.relatedTarget as Node | null;
    const staysInsideSection = !!related && !!sectionRef.current?.contains(related);
    const liveValue = searchFieldRef.current?.querySelector('input')?.value ?? '';
    if (liveValue || staysInsideSection || listMouseDownRef.current) return;
    setSearchOpen(false);
  }, []);

  const handleSearchKeyUp = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Escape') return;
    const liveValue = searchFieldRef.current?.querySelector('input')?.value ?? '';
    if (liveValue) return;
    setSearchOpen(false);
    searchToggleRef.current?.focus();
  }, []);

  const handleListMouseDown = useCallback(() => {
    listMouseDownRef.current = true;
    setTimeout(() => {
      listMouseDownRef.current = false;
    }, 0);
  }, []);

  const handleNotificationClick = (notification: PushNotification) => {
    analytics.onRecentUpdatesNotificationClicked(notification);
    analytics.onNotificationActionLinkClicked(notification, 'recent_updates');
    const kitClick = starterKitUpdateClick(notification);
    if (kitClick) aiAppsAnalytics.onStarterKitNotificationClicked({ ...kitClick, source: 'recent_updates' });
    if (!notification.isRead) {
      markAsRead(notification.id);
    }
  };

  const handleMarkAllClick = async () => {
    const count = unreadCount;
    // The clicked button disables when the count hits zero, which drops its
    // focus — park it on the heading first so it never lands on <body>.
    titleRef.current?.focus();
    analytics.onMarkAllUpdatesReadClicked('recent_updates', count);
    setStatusMessage('All notifications marked as read');
    try {
      await markAllAsRead();
    } catch {
      analytics.onMarkAllUpdatesReadFailed('recent_updates', count);
      setStatusMessage('Could not mark notifications as read');
    }
  };

  const renderHeader = () => (
    <div className={s.header}>
      <div className={s.titleRow}>
        <h2 className={s.title} tabIndex={-1} ref={titleRef}>
          Recent Updates
        </h2>
        {isLoggedIn && unreadCount > 0 && (
          <div className={s.unreadBadge}>
            <span className={s.unreadBadgeText}>Unread {unreadCount}</span>
          </div>
        )}
        {isLoggedIn && (
          <HeaderSearch
            open={searchOpen}
            value={query}
            onOpen={handleSearchOpen}
            onChange={handleSearchChange}
            onBlur={handleSearchBlur}
            onKeyUp={handleSearchKeyUp}
            fieldRef={searchFieldRef}
            toggleRef={searchToggleRef}
          />
        )}
      </div>
      <span role="status" className={s.srOnly}>
        {statusMessage}
      </span>
    </div>
  );

  // The inbox prototype's filter row, between the header and the card: view
  // scoping sits against the list it scopes, beside the bulk action that
  // operates on the same set. Mark-all is grayed out (not hidden) at zero
  // unread. Logged-out viewers never see this row.
  const renderFilters = () =>
    isLoggedIn && (
      <div className={s.filtersRow}>
        <ViewSwitch view={view} unreadCount={unreadCount} onChange={setView} />
        <button type="button" className={s.markAllButton} onClick={handleMarkAllClick} disabled={unreadCount === 0}>
          Mark all as read
        </button>
      </div>
    );

  if (!isLoggedIn) {
    return (
      <section id="recent-updates" className={s.section} ref={sectionRef}>
        {renderHeader()}
        <div className={s.card}>
          <NotLoggedInState />
        </div>
      </section>
    );
  }

  if (isLoading) {
    return (
      <section id="recent-updates" className={s.section} ref={sectionRef}>
        {renderHeader()}
        <div className={s.card}>
          <LoadingIndicator />
        </div>
      </section>
    );
  }

  return (
    <section id="recent-updates" className={s.section} ref={sectionRef}>
      {renderHeader()}
      {renderFilters()}
      <div className={s.card}>
        {sanitizedNotifications.length === 0 ? (
          <EmptyState />
        ) : isListPending ? (
          <LoadingIndicator />
        ) : isApiList && filtered.isError && visibleNotifications.length === 0 ? (
          <div className={s.viewEmptyState}>
            <p className={s.viewEmptyTitle}>Updates did not load</p>
            <button type="button" className={s.viewEmptyAction} onClick={() => filtered.refetch()}>
              Try again
            </button>
          </div>
        ) : isSearching && visibleNotifications.length === 0 ? (
          <div className={s.viewEmptyState}>
            <p className={s.viewEmptyTitle}>No results for &lsquo;{query}&rsquo;</p>
            <p className={s.viewEmptyBody}>Try a different keyword.</p>
          </div>
        ) : visibleNotifications.length === 0 ? (
          // The list has items — just none in this segment (proto copy).
          <div className={s.viewEmptyState}>
            {view === 'unread' ? (
              <>
                <p className={s.viewEmptyTitle}>You&apos;re all caught up</p>
                <p className={s.viewEmptyBody}>Nothing unread right now.</p>
                <button type="button" className={s.viewEmptyAction} onClick={() => setView('all')}>
                  Show all updates
                </button>
              </>
            ) : (
              <>
                <p className={s.viewEmptyTitle}>Nothing read yet</p>
                <p className={s.viewEmptyBody}>Updates you&apos;ve read will collect here.</p>
              </>
            )}
          </div>
        ) : (
          <InfiniteScroll
            scrollableTarget="body"
            loader={null}
            hasMore={hasNextPage}
            dataLength={visibleNotifications.length}
            next={fetchNextPage}
            style={{ overflow: 'unset' }}
          >
            <div className={s.notificationsList} onMouseDown={handleListMouseDown}>
              {visibleNotifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onNotificationClick={handleNotificationClick}
                  variant="page"
                  backTo="/recent-updates"
                />
              ))}
            </div>
            {isFetchingNextPage && <LoadingIndicator />}
            {isListIncomplete && (
              <div className={s.loadMoreFailed}>
                <p>Updates did not load</p>
                <button
                  type="button"
                  className={s.viewEmptyAction}
                  onClick={() => (isFetchNextPageError ? fetchNextPage() : filtered.refetch())}
                >
                  Try again
                </button>
              </div>
            )}
          </InfiniteScroll>
        )}
      </div>
    </section>
  );
}

export default RecentUpdatesSection;
