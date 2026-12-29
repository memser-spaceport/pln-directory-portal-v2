import { create } from 'zustand';

import type { CalendarSource } from '@/analytics/event-calendars.analytics';

import type { CalendarFilters, EventCalendar } from './calendars.types';

/**
 * The calendar modal (LAB-3663): one modal for every page, opened from the "Your calendars" card, "Save as calendar"
 * (view header, chips bar) and the Calendars pages (LAB-3667). `CalendarModalHost` renders it.
 */
export type CalendarModalState =
  | { mode: 'create'; initial: CalendarFilters; source: CalendarSource }
  | { mode: 'edit'; calendar: EventCalendar };

interface CalendarModalStore {
  modal: CalendarModalState | null;
  openCreate: (initial: CalendarFilters, source: CalendarSource) => void;
  openEdit: (calendar: EventCalendar) => void;
  close: () => void;
}

export const useCalendarModalStore = create<CalendarModalStore>((set) => ({
  modal: null,
  openCreate: (initial, source) => set({ modal: { mode: 'create', initial, source } }),
  openEdit: (calendar) => set({ modal: { mode: 'edit', calendar } }),
  close: () => set({ modal: null }),
}));
