import { type Dispatch, type MutableRefObject, type SetStateAction, useCallback, useRef } from 'react';

import { PushNotification } from '@/types/push-notifications.types';

import { UnreadLinksMap } from '../types';
import { removeUnreadLinkUid } from '../utils';
import { saveReadList } from '../utils/saveReadList';

interface UseMarkListAsReadOptions {
  authToken?: string;
  notificationsRef: MutableRefObject<PushNotification[]>;
  unreadLinksMapRef: MutableRefObject<UnreadLinksMap>;
  setNotifications: Dispatch<SetStateAction<PushNotification[]>>;
  setUnreadCount: Dispatch<SetStateAction<number>>;
}

/**
 * The one sender for notifications that are marked as read without a click (LAB-3834). Ids that come together go in
 * one request, each id once. Rows show as read at once; the ones that were not saved go back to unread and are not
 * sent again until the page is loaded again.
 */
export function useMarkListAsRead(options: UseMarkListAsReadOptions) {
  const { authToken, notificationsRef, unreadLinksMapRef, setNotifications, setUnreadCount } = options;

  // Ids that are being saved, and ids that could not be saved.
  const blockedRef = useRef(new Set<string>());
  const queueRef = useRef<string[]>([]);
  const isSendingRef = useRef(false);

  const showAs = useCallback(
    (isRead: boolean, uids: Set<string>) => {
      const changed = notificationsRef.current.filter((n) => uids.has(n.id) && Boolean(n.isRead) !== isRead);
      if (changed.length === 0) return;

      setNotifications((prev) => prev.map((n) => (uids.has(n.id) ? { ...n, isRead } : n)));
      setUnreadCount((c) => Math.max(0, c + (isRead ? -changed.length : changed.length)));
    },
    [notificationsRef, setNotifications, setUnreadCount],
  );

  const markListAsRead = useCallback(
    async (uids: string[]) => {
      const fresh = uids.filter((uid) => !blockedRef.current.has(uid));
      if (!authToken || fresh.length === 0) return;

      fresh.forEach((uid) => {
        blockedRef.current.add(uid);
        removeUnreadLinkUid(uid, unreadLinksMapRef.current);
      });
      queueRef.current.push(...fresh);
      showAs(true, new Set(fresh));

      if (isSendingRef.current) return;
      isSendingRef.current = true;
      // Lets the other effects of this render add their ids to the same request.
      await Promise.resolve();

      while (queueRef.current.length > 0) {
        const sent = queueRef.current.splice(0);
        const saved = new Set(await saveReadList(authToken, sent));

        // Both again, because the lists may have been read from the API before the save ended.
        saved.forEach((uid) => {
          blockedRef.current.delete(uid);
          removeUnreadLinkUid(uid, unreadLinksMapRef.current);
        });
        showAs(true, saved);
        // Only what is still blocked: "mark all as read" may have saved the rest in the meantime.
        showAs(false, new Set(sent.filter((uid) => blockedRef.current.has(uid))));
      }
      isSendingRef.current = false;
    },
    [authToken, showAs, unreadLinksMapRef],
  );

  /** A notification that was sent again is new again. */
  const allowAgain = useCallback((uid: string) => blockedRef.current.delete(uid), []);

  /** For "mark all as read", here or in another tab: these rows are read, also if a save that is running fails. */
  const confirmAllRead = useCallback(
    (uids: string[]) => {
      blockedRef.current.clear();
      showAs(true, new Set(uids));
    },
    [showAs],
  );

  return { markListAsRead, allowAgain, confirmAllRead };
}
