'use client';

import { createContext, useContext, type ReactNode } from 'react';

import { useCurrentUserStore } from '@/services/auth/store';
import { calendarTexts } from '@/services/events/calendars';
import type { CalendarNotifications } from '@/services/events/calendars.types';
import { useGetCalendarUpdateEmailsSetting } from '@/services/members/hooks/useGetCalendarUpdateEmailsSetting';

/*
 * Whether calendars notify (LAB-3705), as the backend's switch says. The route reads it on the server and provides it
 * once, so every text and icon on the page follows the same answer. Without a provider it is off: nothing is promised.
 */
const CalendarNotificationsContext = createContext<CalendarNotifications>({ inApp: false, email: false });

/** The signed-in member turned all event emails off (LAB-3751): known only once their setting has loaded. */
const MemberEmailsOffContext = createContext(false);

/** Reads the member's own event emails setting; mounted only while calendars notify and email. */
function MemberEmailsOff({ children }: { children: ReactNode }) {
  const uid = useCurrentUserStore((state) => state.currentUser?.uid ?? null);
  const { data } = useGetCalendarUpdateEmailsSetting(uid);
  return (
    <MemberEmailsOffContext.Provider value={data?.calendarUpdateEmailsEnabled === false}>
      {children}
    </MemberEmailsOffContext.Provider>
  );
}

export function CalendarNotificationsProvider({
  value,
  children,
}: {
  value: CalendarNotifications;
  children: ReactNode;
}) {
  return (
    <CalendarNotificationsContext.Provider value={value}>
      {value.inApp && value.email ? <MemberEmailsOff>{children}</MemberEmailsOff> : children}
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
  return calendarTexts({ ...notifications, email: notifications.email && !memberOff }).toast;
}
