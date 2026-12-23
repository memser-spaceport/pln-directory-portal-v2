'use client';

import { createContext, useContext, type ReactNode } from 'react';

import { useCurrentUserStore } from '@/services/auth/store';
import { calendarsEmail, calendarTexts } from '@/services/events/calendars';
import type { CalendarNotificationsAnswer } from '@/services/events/calendars.types';
import { useCalendarNotificationsAnswer } from '@/services/events/hooks/useCalendarNotificationsAnswer';
import { useGetCalendarUpdateEmailsSetting } from '@/services/members/hooks/useGetCalendarUpdateEmailsSetting';

/*
 * Whether calendars notify (LAB-3705), as the backend's switch says. The route reads it on the server and provides it
 * once, so every text and icon on the page follows the same answer. Unknown when the read failed, and without a
 * provider: nothing is promised, and nothing is denied (LAB-3751).
 */
const CalendarNotificationsContext = createContext<CalendarNotificationsAnswer>('unknown');

/** The signed-in member turned all event emails off (LAB-3751): known only once their setting has loaded. */
const MemberEmailsOffContext = createContext(false);

/**
 * Reads the member's own event emails setting, only while calendars notify and email (`enabled`). Always rendered, so
 * a switch that flips on a refresh changes words only and never remounts the page below.
 */
function MemberEmailsOff({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const uid = useCurrentUserStore((state) => state.currentUser?.uid ?? null);
  const { data } = useGetCalendarUpdateEmailsSetting(uid, enabled);
  return (
    <MemberEmailsOffContext.Provider value={enabled && data?.calendarUpdateEmailsEnabled === false}>
      {children}
    </MemberEmailsOffContext.Provider>
  );
}

export function CalendarNotificationsProvider({
  value,
  children,
}: {
  /** What the server read; when unknown, the browser asks once more. */
  value: CalendarNotificationsAnswer;
  children: ReactNode;
}) {
  const answer = useCalendarNotificationsAnswer(value);
  return (
    <CalendarNotificationsContext.Provider value={answer}>
      <MemberEmailsOff enabled={calendarsEmail(answer)}>{children}</MemberEmailsOff>
    </CalendarNotificationsContext.Provider>
  );
}

export const useCalendarNotifications = () => useContext(CalendarNotificationsContext);

/**
 * What the "You're subscribed" toast adds (LAB-3751): the page's texts follow the backend's switch, but the toast also
 * drops the email part once it knows the member turned all event emails off.
 */
export function useSubscribedToastNotice(): string | null {
  const notifications = useCalendarNotifications();
  const memberOff = useContext(MemberEmailsOffContext);
  if (notifications === 'unknown') return calendarTexts(notifications).toast;
  return calendarTexts({ ...notifications, email: notifications.email && !memberOff }).toast;
}
