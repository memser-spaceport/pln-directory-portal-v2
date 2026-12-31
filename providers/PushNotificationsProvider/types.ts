import { PushNotification } from '@/types/push-notifications.types';

export interface PushNotificationsContextValue {
  notifications: PushNotification[];
  unreadCount: number;
  /** The API has more updates than `notifications` holds, and can filter them (LAB-3838). */
  hasMoreOnApi: boolean;
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  markAsRead: (id: string) => void;
  /** For notifications that are read without a click: one request for the whole list (LAB-3834). */
  markListAsRead: (ids: string[]) => void;
  /** Rejects on API failure (after rolling back) so surfaces can report it —
   *  there is no toast/undo in this flow, analytics is the only failure signal. */
  markAllAsRead: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

export type UnreadLinksMap = Map<string, Set<string>>;
