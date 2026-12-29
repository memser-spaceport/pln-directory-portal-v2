'use client';

import { useEventCalendarsAnalytics } from '@/analytics/event-calendars.analytics';
import { useLoginRedirect } from '@/components/core/login/utils/loginRedirect';
import { useCalendarModalStore } from '@/services/events/calendar-modal.store';
import type { CalendarFilters } from '@/services/events/calendars.types';

/**
 * "Save as calendar" (LAB-3666), from a view's header or beside the chips' "Clear all": opens the calendar modal with
 * the page's filters; signed out, it asks to sign in instead.
 */
export function useSaveAsCalendar(prefill: CalendarFilters, signedIn: boolean, from: 'header' | 'chips') {
  const goToLogin = useLoginRedirect();
  const analytics = useEventCalendarsAnalytics();
  const openCreate = useCalendarModalStore((state) => state.openCreate);
  return () => {
    if (!signedIn) {
      goToLogin();
      return;
    }
    analytics.onCalendarSaveOpened({ from });
    openCreate(prefill, from);
  };
}
