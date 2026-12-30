import { type MutableRefObject, useEffect } from 'react';

import { UnreadLinksMap } from '../types';

import { useGetPathToCompareNotificationLink } from './useGetPathToCompareNotificationLink';

interface UseAutoMarkOnNavigationOptions {
  isLoading: boolean;
  unreadLinksMapRef: MutableRefObject<UnreadLinksMap>;
  markListAsRead: (uids: string[]) => void;
}

/**
 * Automatically marks notifications as read when the user is on the page that they link to. The map gets its ids from
 * the unread links and then from the loaded rows, so this waits for both: one page load sends one request.
 */
export function useAutoMarkOnNavigation(input: UseAutoMarkOnNavigationOptions) {
  const { isLoading, unreadLinksMapRef, markListAsRead } = input;

  const pathToCompareNotyLink = useGetPathToCompareNotificationLink();

  useEffect(() => {
    if (isLoading || !pathToCompareNotyLink) return;

    markListAsRead([...(unreadLinksMapRef.current.get(pathToCompareNotyLink) ?? [])]);
  }, [isLoading, pathToCompareNotyLink, unreadLinksMapRef, markListAsRead]);
}
