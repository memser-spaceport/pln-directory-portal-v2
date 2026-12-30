import { markNotificationAsRead, markNotificationsAsRead } from '@/services/push-notifications.service';

/** The most ids the API takes in one request. */
const MAX_PER_REQUEST = 200;
/** For an API without the list route: it takes 10 single requests a second, and the member's own clicks need a few. */
const MAX_SINGLE_REQUESTS = 8;

/**
 * Saves notifications as read, 200 at a time, and returns the ids that are read now. Never throws: it stops at the
 * first part that fails, and what was not saved is tried again on the next page load.
 */
export async function saveReadList(authToken: string, uids: string[]): Promise<string[]> {
  const saved: string[] = [];

  for (let i = 0; i < uids.length; i += MAX_PER_REQUEST) {
    try {
      const read = await markNotificationsAsRead(authToken, uids.slice(i, i + MAX_PER_REQUEST));
      if (!read) return saveOneByOne(authToken, uids.slice(0, MAX_SINGLE_REQUESTS));
      saved.push(...read);
    } catch (err) {
      console.error('[auto-mark] Failed to mark notifications as read:', err);
      break;
    }
  }

  return saved;
}

async function saveOneByOne(authToken: string, uids: string[]): Promise<string[]> {
  const results = await Promise.allSettled(uids.map((uid) => markNotificationAsRead(authToken, uid)));
  return uids.filter((_, i) => results[i].status === 'fulfilled');
}
