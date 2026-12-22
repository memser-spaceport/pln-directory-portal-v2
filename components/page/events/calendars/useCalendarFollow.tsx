'use client';

import type { MouseEvent } from 'react';

import { useEventCalendarsAnalytics, type CalendarFollowSource } from '@/analytics/event-calendars.analytics';
import { useLoginRedirect } from '@/components/core/login/utils/loginRedirect';
import { toast } from '@/components/core/ToastContainer';
import { calendarTexts } from '@/services/events/calendars';
import type { CalendarFollowTarget, EventCalendar, MyEventCalendars } from '@/services/events/calendars.types';
import {
  useFollowCalendarTarget,
  useMyEventCalendars,
  useUnfollowCalendarTarget,
} from '@/services/events/hooks/useEventCalendars';

import { useCalendarNotifications } from './CalendarNotificationsContext';
import { toastSubscribed } from './SubscribedToast';
import {
  cancelSubscribeMotion,
  followKey,
  launchSubscribeMotion,
  pressBox,
  showInYourCalendars,
} from './subscribeMotion/subscribeMotion';

/** Whether "mine" follows the target: a city whatever its case, a calendar by its uid. */
export function isFollowing(mine: MyEventCalendars | undefined, target: CalendarFollowTarget): boolean {
  if (!mine) return false;
  switch (target.type) {
    case 'FOCUS_AREA':
      return mine.followed.focusAreas.includes(target.value.toUpperCase());
    case 'CITY':
      return mine.followed.cities.some((c) => c.toLowerCase() === target.value.toLowerCase());
    case 'EVENT_CALENDAR':
      return mine.followed.calendars.some((c) => c.uid === target.value);
  }
}

/**
 * Follow and unfollow one focus area, city or shared calendar (LAB-3663). Signed out, a press opens the sign-in prompt
 * and follows nothing. A follow shows "You're subscribed to <name>.", and that they will be notified while calendars
 * notify, and flies into Your calendars (LAB-3705); a failed call puts the button back and says so.
 */
export function useCalendarFollow({
  target,
  name,
  signedIn,
  calendar,
  source = 'all-events',
}: {
  target: CalendarFollowTarget;
  /** What the toast and the button's name call it: "Neurotech", "Berlin". */
  name: string;
  signedIn: boolean;
  /** A shared calendar's object, so "Your calendars" can list it at once. */
  calendar?: EventCalendar;
  /** Where the button is, for analytics (LAB-3667). */
  source?: CalendarFollowSource;
}) {
  const goToLogin = useLoginRedirect();
  const analytics = useEventCalendarsAnalytics();
  const { toast: notice } = calendarTexts(useCalendarNotifications());
  const { data: mine } = useMyEventCalendars(signedIn);
  const follow = useFollowCalendarTarget();
  const unfollow = useUnfollowCalendarTarget();
  const following = isFollowing(mine, target) || (target.type === 'EVENT_CALENDAR' && !mine && !!calendar?.isFollowed);

  const toggle = (event: MouseEvent<HTMLElement>) => {
    if (!signedIn) {
      goToLogin();
      return;
    }
    const onError = () => {
      cancelSubscribeMotion(followKey(target));
      toast.error('Could not update your calendars. Try again.');
    };
    if (following) {
      cancelSubscribeMotion(followKey(target));
      unfollow.mutate({ target }, { onError });
      analytics.onCalendarUnfollowed({ type: target.type, source });
      return;
    }
    follow.mutate(
      { target, calendar },
      {
        onSuccess: () => toastSubscribed({ name, notice, onShow: showInYourCalendars(target) }),
        onError,
      },
    );
    analytics.onCalendarFollowed({ type: target.type, source });
    // Last: the row joins the list at the press, and the call and the toast wait for no motion.
    launchSubscribeMotion({ from: pressBox(event), target, label: name, filters: calendar?.filters });
  };

  return { following, toggle };
}
