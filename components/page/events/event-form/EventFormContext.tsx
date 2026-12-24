'use client';

import { createContext, useContext } from 'react';

import type { StoredEventDates } from '@/services/events/event-form';

export interface EventFormContextValue {
  /** The submit page or the edit page. */
  variant: 'submit' | 'edit';
  /** A request is running: every control is disabled. */
  busy: boolean;
  /** The edit page only: the loaded event's dates and times, as the form first showed them. */
  storedDates?: StoredEventDates;
}

const EventFormContext = createContext<EventFormContextValue>({ variant: 'submit', busy: false });

export const EventFormProvider = EventFormContext.Provider;

/** What a form section needs to know about the form around it. */
export const useEventFormContext = () => useContext(EventFormContext);
