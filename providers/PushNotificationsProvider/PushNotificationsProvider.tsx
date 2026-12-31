'use client';

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { usePushNotifications } from '@/hooks/usePushNotifications';
import {
  patchFilteredNotificationRead,
  refreshFilteredNotifications,
} from '@/services/push-notifications/hooks/useFilteredNotifications';
import {
  patchInfiniteNotificationsAllRead,
  restoreInfiniteNotifications,
} from '@/services/push-notifications/hooks/useInfiniteNotifications';
import {
  PushNotification,
  NotificationUpdatePayload,
  NotificationCountPayload,
} from '@/types/push-notifications.types';
import {
  getUnreadLinks,
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '@/services/push-notifications.service';

import { UnreadLinksMap } from './types';

import { sanitizeNotification, normalizeLink, addUnreadLinkEntry, removeUnreadLinkUid } from './utils';

import { useAutoMarkOnNavigation } from './hooks/useAutoMarkOnNavigation';
import { useMarkListAsRead } from './hooks/useMarkListAsRead';
import { useGetPathToCompareNotificationLink } from './hooks/useGetPathToCompareNotificationLink';

import { PushNotificationsContext } from './PushNotificationsContext';

interface PushNotificationsProviderProps {
  children: React.ReactNode;
  authToken?: string;
  enabled?: boolean;
}

export function PushNotificationsProvider({ children, authToken, enabled = true }: PushNotificationsProviderProps) {
  const [notifications, setNotifications] = useState<PushNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [hasMoreOnApi, setHasMoreOnApi] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // The /recent-updates list renders from the infinite-notifications react-query
  // cache, not from this provider's state — bulk read-state changes have to
  // reach both, and only the provider sees both (the navbar bell is global, so
  // mark-all can be clicked from the bell while that page is on screen).
  const queryClient = useQueryClient();

  // One mark-all API call at a time, across every surface that can trigger it.
  const markAllInFlightRef = useRef(false);

  // Updates that are not among the loaded 50 and were pressed: search on /recent-updates shows such rows (LAB-3838).
  const olderPressedRef = useRef(new Set<string>());

  // Ref mirror of notifications for synchronous access in callbacks
  // (avoids calling setUnreadCount inside setNotifications updater, which React strict mode double-invokes)
  const notificationsRef = useRef<PushNotification[]>([]);
  notificationsRef.current = notifications;

  // Normalized link → set of notification UIDs for auto-marking on navigation
  const unreadLinksMapRef = useRef<UnreadLinksMap>(new Map());

  // Guards against concurrent fetchNotifications calls (connection flapping)
  const isFetchingRef = useRef(false);
  // Tracks whether WS has connected at least once (to distinguish initial connect from reconnect)
  const hasConnectedOnceRef = useRef(false);

  const pathToCompareNotyLink = useGetPathToCompareNotificationLink();

  const { markListAsRead, allowAgain, confirmAllRead } = useMarkListAsRead({
    authToken,
    notificationsRef,
    unreadLinksMapRef,
    setNotifications,
    setUnreadCount,
  });

  const fetchUnreadLinks = useCallback(async () => {
    if (!authToken) {
      return;
    }

    try {
      const links = await getUnreadLinks(authToken);
      const map = new Map<string, Set<string>>();
      for (const entry of links) {
        addUnreadLinkEntry(entry, map);
      }
      unreadLinksMapRef.current = map;
    } catch (err) {
      console.error('Failed to fetch unread links:', err);
    }
  }, [authToken]);

  // Fetch initial notifications on mount
  const fetchNotifications = useCallback(async () => {
    if (!authToken || isFetchingRef.current) {
      return;
    }

    isFetchingRef.current = true;
    setIsLoading(true);
    try {
      await fetchUnreadLinks();

      const data = await getNotifications(authToken, { limit: 50 });

      // Seed the map from the notification list itself.
      // getUnreadLinks may omit public/broadcast notifications (e.g. NEW_FEATURE),
      // so augmenting here ensures every unread notification with a link is auto-markable.
      for (const n of data.notifications) {
        const uid = n.uid ?? n.id;
        if (!n.isRead && uid && n.link) {
          addUnreadLinkEntry({ uid, link: n.link }, unreadLinksMapRef.current);
        }
      }

      setNotifications(
        data.notifications.map((n) =>
          sanitizeNotification({
            ...n,
            id: n.uid ?? n.id, // Normalize id field
          }),
        ),
      );
      setUnreadCount(data.unreadCount);
      setHasMoreOnApi(!!data.applied && data.total > data.notifications.length);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      isFetchingRef.current = false;
      setIsLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    if (enabled && authToken) {
      fetchNotifications();
    }
  }, [enabled, authToken, fetchNotifications]);

  // Handle new notification from WebSocket
  const handleNewNotification = useCallback(
    (notification: PushNotification) => {
      const { link } = notification;
      const uid = notification.uid ?? notification.id;
      if (uid) allowAgain(uid);

      // Mark notification as "read" if we are on the page that is mentioned in the notification
      if (uid && link && authToken) {
        const normalized = normalizeLink(link);

        if (normalized === pathToCompareNotyLink) {
          markListAsRead([uid]);

          return;
        }
      }

      const sanitized = sanitizeNotification(notification);
      const notificationId = sanitized.id;

      // Check current state via ref (synchronous, not inside a state updater)
      const existing = notificationsRef.current.find((n) => n.id === notificationId);
      const shouldIncrementCount = !existing || existing.isRead;

      setNotifications((prev) => {
        const existingIndex = prev.findIndex((n) => n.id === notificationId);
        if (existingIndex !== -1) {
          // Already exists — replace with updated content and move to top
          const updated = [...prev];
          updated.splice(existingIndex, 1);
          return [{ ...sanitized, isRead: false }, ...updated];
        }
        // New notification
        return [{ ...sanitized, isRead: false }, ...prev];
      });

      if (shouldIncrementCount) {
        setUnreadCount((c) => c + 1);
      }

      if (uid && link) {
        addUnreadLinkEntry({ uid, link }, unreadLinksMapRef.current);
        // The map keeps the query of IRL links, which the check above does not, so this page can still be theirs.
        if (unreadLinksMapRef.current.get(pathToCompareNotyLink)?.has(uid)) markListAsRead([uid]);
      }
    },
    [authToken, pathToCompareNotyLink, markListAsRead, allowAgain],
  );

  // Handle notification update from WebSocket (sync across devices)
  const handleNotificationUpdate = useCallback((payload: NotificationUpdatePayload) => {
    if (payload.status === 'deleted') {
      const notification = notificationsRef.current.find((n) => n.id === payload.id);
      if (notification && !notification.isRead) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      setNotifications((prev) => prev.filter((n) => n.id !== payload.id));
    }
  }, []);

  // Handle count update from WebSocket
  const handleCountUpdate = useCallback(
    (payload: NotificationCountPayload) => {
      setUnreadCount(payload.unreadCount);
      if (payload.unreadCount === 0) {
        confirmAllRead([]);
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        // A mark-all in another tab reaches this tab as count:0 — its
        // /recent-updates rows live in the query cache, not in this state.
        patchInfiniteNotificationsAllRead(queryClient);
        refreshFilteredNotifications(queryClient);
      }
    },
    [queryClient, confirmAllRead],
  );

  const {
    isConnected,
    connectionEstablished,
    error,
    markAsRead: wsMarkAsRead,
    markAllAsRead: wsMarkAllAsRead,
  } = usePushNotifications({
    token: authToken,
    enabled: enabled && Boolean(authToken),
    onNewNotification: handleNewNotification,
    onNotificationUpdate: handleNotificationUpdate,
    onCountUpdate: handleCountUpdate,
  });

  // Track previous server-acknowledged auth state to detect reconnections.
  // Keyed on `connectionEstablished` (set by `connection:success`) rather than
  // `isConnected` (transport-level), so a doomed-loop cycle of connect→reject
  // never triggers a refetch.
  const wasEstablishedRef = useRef(connectionEstablished);

  // Refetch notifications on WebSocket reconnect to catch any missed events
  useEffect(() => {
    const wasDisestablished = !wasEstablishedRef.current;
    const isNowEstablished = connectionEstablished;

    // Update ref for next comparison
    wasEstablishedRef.current = connectionEstablished;

    if (!isNowEstablished || !authToken) {
      return;
    }

    // Skip the first connection — the mount effect already fetches
    if (!hasConnectedOnceRef.current) {
      hasConnectedOnceRef.current = true;
      return;
    }

    // Only refetch on actual reconnections (was disconnected, now connected again)
    if (wasDisestablished) {
      void fetchNotifications();
    }
  }, [connectionEstablished, authToken, fetchNotifications]);

  // Auto-mark notifications as read when user navigates to a matching page
  useAutoMarkOnNavigation({ isLoading, unreadLinksMapRef, markListAsRead });

  // Mark single notification as read
  const markAsRead = useCallback(
    async (id: string) => {
      const notification = notifications.find((n) => n.id === id);
      if (notification ? notification.isRead : olderPressedRef.current.has(id)) return;
      if (!notification) olderPressedRef.current.add(id);

      // Optimistic update
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
      patchFilteredNotificationRead(queryClient, id, true);

      // Call REST API
      if (authToken) {
        try {
          await markNotificationAsRead(authToken, id);
          refreshFilteredNotifications(queryClient);
        } catch (err) {
          console.error('Failed to mark notification as read:', err);
          // Revert optimistic update on error
          setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: false } : n)));
          setUnreadCount((prev) => prev + 1);
          patchFilteredNotificationRead(queryClient, id, false);
          olderPressedRef.current.delete(id);
        }
      }

      // Notify other devices via WebSocket
      wsMarkAsRead(id);

      // Remove from unread links map so auto-marking won't re-trigger
      removeUnreadLinkUid(id, unreadLinksMapRef.current);
    },
    [notifications, authToken, wsMarkAsRead, queryClient],
  );

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    // Count-based guard, not `some(!isRead)` over the loaded list: this state
    // holds only the newest 50, so unread items older than that would
    // otherwise silently skip the API call.
    if (markAllInFlightRef.current || unreadCount === 0) return;
    markAllInFlightRef.current = true;

    // Snapshots for rollback. id → isRead (not a copy of the array), so a
    // notification that arrives over the WebSocket mid-flight survives the
    // rollback with its own read state instead of being clobbered.
    const previousReadById = new Map(notificationsRef.current.map((n) => [n.id, n.isRead]));
    const previousCount = unreadCount;
    const previousPages = patchInfiniteNotificationsAllRead(queryClient);

    // Optimistic update
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);

    try {
      if (authToken) {
        await markAllNotificationsAsRead(authToken);
      }

      // Success-only side effects: a failed request must not tell other tabs
      // "all read", and auto-mark-on-navigation must keep its map so it can
      // still PATCH the notifications that are in fact unread.
      wsMarkAllAsRead();
      unreadLinksMapRef.current.clear();
      confirmAllRead([...previousReadById.keys()]);
      refreshFilteredNotifications(queryClient);
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);

      // Revert optimistic updates on error (merge, never replace)
      setNotifications((prev) =>
        prev.map((n) => {
          const wasRead = previousReadById.get(n.id);
          return wasRead === undefined ? n : { ...n, isRead: wasRead };
        }),
      );
      setUnreadCount(previousCount);
      if (previousPages) {
        restoreInfiniteNotifications(queryClient, previousPages);
      }

      // Surfaces report the failure (analytics is the only failure signal —
      // this flow has no toast or undo by design).
      throw err;
    } finally {
      markAllInFlightRef.current = false;
    }
  }, [unreadCount, authToken, wsMarkAllAsRead, queryClient, confirmAllRead]);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      hasMoreOnApi,
      isConnected,
      isLoading,
      error,
      markAsRead,
      markListAsRead,
      markAllAsRead,
      refreshNotifications: fetchNotifications,
    }),
    [
      notifications,
      unreadCount,
      hasMoreOnApi,
      isConnected,
      isLoading,
      error,
      markAsRead,
      markListAsRead,
      markAllAsRead,
      fetchNotifications,
    ],
  );

  return <PushNotificationsContext.Provider value={value}>{children}</PushNotificationsContext.Provider>;
}
