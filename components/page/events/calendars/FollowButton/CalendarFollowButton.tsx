'use client';

import type { CalendarFollowSource } from '@/analytics/event-calendars.analytics';
import type { CalendarFollowTarget, EventCalendar } from '@/services/events/calendars.types';

import { useCalendarFollow } from '../useCalendarFollow';
import { FollowButton } from './FollowButton';

/** A FollowButton wired to the member's follows (LAB-3663): the focus area and city headers, the calendar pages. */
export function CalendarFollowButton({
  target,
  name,
  signedIn,
  calendar,
  size = 's',
  secondary = false,
  className,
  source,
}: {
  target: CalendarFollowTarget;
  name: string;
  signedIn: boolean;
  calendar?: EventCalendar;
  size?: 'xs' | 's';
  secondary?: boolean;
  className?: string;
  /** Where the button is, for analytics; All Events by default. */
  source?: CalendarFollowSource;
}) {
  const { following, toggle } = useCalendarFollow({ target, name, signedIn, calendar, source });
  return (
    <FollowButton
      following={following}
      onClick={toggle}
      name={name}
      size={size}
      bell
      secondary={secondary}
      className={className}
    />
  );
}
