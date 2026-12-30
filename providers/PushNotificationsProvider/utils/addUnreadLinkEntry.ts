import { UnreadLink } from '@/services/push-notifications.service';

import { normalizeLink } from './normalizeLink';
import { UnreadLinksMap } from '@/providers/PushNotificationsProvider/types';
import { IRL_GATHERING_ROUTE } from '@/constants/routes';

export function addUnreadLinkEntry(entry: UnreadLink, map: UnreadLinksMap) {
  const { uid, link } = entry;

  let normalized: string;
  if (link.includes(IRL_GATHERING_ROUTE)) {
    // IRL routes need query params preserved, written as `useGetPathToCompareNotificationLink` writes them: the backend
    // sends the plain place name ("New York"), the page path has "New+York". The base is only for relative links.
    try {
      const url = new URL(link, 'https://os.pl.xyz');
      normalized = `${url.pathname}?${url.searchParams.toString()}`;
    } catch {
      normalized = link.split('#')[0];
    }
  } else {
    normalized = normalizeLink(link);
  }

  const existing = map.get(normalized);

  if (existing) {
    existing.add(uid);
  } else {
    map.set(normalized, new Set([uid]));
  }
}
