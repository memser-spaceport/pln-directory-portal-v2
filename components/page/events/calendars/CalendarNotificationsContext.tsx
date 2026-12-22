'use client';

import { createContext, useContext, type ReactNode } from 'react';

import type { CalendarNotifications } from '@/services/events/calendars.types';

/*
 * Whether calendars notify (LAB-3705), as the backend's switch says. The route reads it on the server and provides it
 * once, so every text and icon on the page follows the same answer. Without a provider it is off: nothing is promised.
 */
const CalendarNotificationsContext = createContext<CalendarNotifications>({ inApp: false, email: false });

export function CalendarNotificationsProvider({
  value,
  children,
}: {
  value: CalendarNotifications;
  children: ReactNode;
}) {
  return <CalendarNotificationsContext.Provider value={value}>{children}</CalendarNotificationsContext.Provider>;
}

export const useCalendarNotifications = () => useContext(CalendarNotificationsContext);
