import { PushNotification } from '@/types/push-notifications.types';

const API_URL = process.env.DIRECTORY_API_URL;

interface GetNotificationsResponse {
  notifications: PushNotification[];
  total: number;
  unreadCount: number;
  /** What the API filtered by. An older API sends none: it ignores `readOnly` and `search` (LAB-3838). */
  applied?: { view: 'all' | 'unread' | 'read'; search: string };
}

interface GetUnreadCountResponse {
  unreadCount: number;
}

export interface UnreadLink {
  uid: string;
  link: string;
}

interface GetUnreadLinksResponse {
  unreadLinks: UnreadLink[];
}

/**
 * Fetch notifications for the current user
 */
export async function getNotifications(
  authToken: string,
  options?: { limit?: number; offset?: number; unreadOnly?: boolean; readOnly?: boolean; search?: string },
): Promise<GetNotificationsResponse> {
  const params = new URLSearchParams();
  if (options?.limit) params.set('limit', options.limit.toString());
  if (options?.offset) params.set('offset', options.offset.toString());
  if (options?.unreadOnly) params.set('unreadOnly', 'true');
  if (options?.readOnly) params.set('readOnly', 'true');
  if (options?.search) params.set('search', options.search);

  const response = await fetch(`${API_URL}/v1/push-notifications?${params}`, {
    headers: {
      Authorization: `Bearer ${authToken}`,
    },
    cache: 'no-store', // Prevent browser caching to ensure fresh data
  });

  if (!response.ok) {
    throw new Error('Failed to fetch notifications');
  }

  return response.json();
}

/**
 * Get unread notification count
 */
export async function getUnreadCount(authToken: string): Promise<number> {
  const response = await fetch(`${API_URL}/v1/push-notifications/unread-count`, {
    headers: {
      Authorization: `Bearer ${authToken}`,
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error('Failed to fetch unread count');
  }

  const data: GetUnreadCountResponse = await response.json();
  return data.unreadCount;
}

/**
 * Mark a notification as read
 */
export async function markNotificationAsRead(
  authToken: string,
  notificationUid: string
): Promise<void> {
  const response = await fetch(`${API_URL}/v1/push-notifications/${notificationUid}/read`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${authToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Failed to mark notification as read');
  }
}

/**
 * Mark a list of notifications as read, 200 at most (LAB-3834). Returns the ids that are read now, or null when the
 * API does not have this route yet.
 */
export async function markNotificationsAsRead(authToken: string, uids: string[]): Promise<string[] | null> {
  const response = await fetch(`${API_URL}/v1/push-notifications/read`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${authToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ uids }),
  });

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error('Failed to mark notifications as read');
  }

  const data: { uids: string[] } = await response.json();
  return data.uids;
}

/**
 * Mark all notifications as read
 */
export async function markAllNotificationsAsRead(authToken: string): Promise<void> {
  const response = await fetch(`${API_URL}/v1/push-notifications/mark-all-read`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${authToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Failed to mark all notifications as read');
  }
}

/**
 * Get all unread notification links for client-side matching
 */
export async function getUnreadLinks(
  authToken: string,
): Promise<UnreadLink[]> {
  const response = await fetch(`${API_URL}/v1/push-notifications/unread-links`, {
    headers: {
      Authorization: `Bearer ${authToken}`,
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error('Failed to fetch unread links');
  }

  const data: GetUnreadLinksResponse = await response.json();
  return data.unreadLinks;
}
