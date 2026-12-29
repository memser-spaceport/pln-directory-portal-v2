'use client';

import type { MouseEvent } from 'react';

import { useEventCalendarsAnalytics, type CalendarFollowSource } from '@/analytics/event-calendars.analytics';
import { useLoginRedirect } from '@/components/core/login/utils/loginRedirect';
import { toast } from '@/components/core/ToastContainer';
import type { CalendarFollowTarget, EventCalendar, MyEventCalendars } from '@/services/events/calendars.types';
import {
  useFollowCalendarTarget,
  useMyEventCalendars,
  useUnfollowCalendarTarget,
} from '@/services/events/hooks/useEventCalendars';

import { useSubscribedToastNotice } from './CalendarNotificationsContext';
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
 * One subscription at the press: the call, the toast, the event and the flight into Your calendars. Apart from the
 * button, because All Events' card subscribes from rows that go at the press (LAB-3808), and React Query drops the
 * callbacks of a component that is gone: whoever stays on the page calls this.
 */
export function useSubscribeToCalendar(source: CalendarFollowSource) {
  const analytics = useEventCalendarsAnalytics();
  const notice = useSubscribedToastNotice();
  const follow = useFollowCalendarTarget();

  return (
    event: MouseEvent<HTMLElement>,
    {
      target,
      name,
      calendar,
      own = false,
      onRefused,
    }: {
      target: CalendarFollowTarget;
      name: string;
      calendar?: EventCalendar;
      /** The member's own calendar: its notices turn on, with no toast and no flight. */
      own?: boolean;
      onRefused?: () => void;
    },
  ) => {
    follow.mutate(
      { target, calendar },
      {
        onSuccess: () => {
          if (!own) toastSubscribed({ name, notice, onShow: showInYourCalendars(target) });
        },
        onError: () => {
          toastRefused(target);
          onRefused?.();
        },
      },
    );
    analytics.onCalendarFollowed({ type: target.type, source, ...(own && { is_owner: true as const }) });
    if (own) return;
    // Last: the row joins the list at the press, and the call and the toast wait for no motion.
    launchSubscribeMotion({ from: pressBox(event), target, label: name, filters: calendar?.filters });
  };
}

function toastRefused(target: CalendarFollowTarget) {
  cancelSubscribeMotion(followKey(target));
  toast.error('Could not update your calendars. Try again.');
}

/**
 * Follow and unfollow one focus area, city or shared calendar (LAB-3663). Signed out, a press opens the sign-in prompt
 * and follows nothing. A follow shows "You're subscribed to <name>.", and that they will be notified while calendars
 * notify, and flies into Your calendars (LAB-3705); a failed call puts the button back and says so.
 *
 * On the member's own calendar it turns their notices on and off (LAB-3751). That calendar is in Your calendars either
 * way, so only the button changes: no toast and nothing flies.
 */
export function useCalendarFollow({
  target,
  name,
  signedIn,
  calendar,
  source,
}: {
  target: CalendarFollowTarget;
  /** What the toast and the button's name call it: "Neurotech", "Berlin". */
  name: string;
  signedIn: boolean;
  /** A shared calendar's object, so "Your calendars" can list it at once. */
  calendar?: EventCalendar;
  /** Where the button is, for analytics (LAB-3667). */
  source: CalendarFollowSource;
}) {
  const goToLogin = useLoginRedirect();
  const analytics = useEventCalendarsAnalytics();
  const subscribe = useSubscribeToCalendar(source);
  const { data: mine } = useMyEventCalendars(signedIn);
  const unfollow = useUnfollowCalendarTarget();
  // Never in `followed`: an own calendar says itself whether its owner gets notices.
  const own = calendar?.isOwner ? (mine?.created.find((c) => c.uid === calendar.uid) ?? calendar) : null;
  const following = own
    ? own.isFollowed
    : isFollowing(mine, target) || (target.type === 'EVENT_CALENDAR' && !mine && !!calendar?.isFollowed);

  const toggle = (event: MouseEvent<HTMLElement>) => {
    if (!signedIn) {
      goToLogin();
      return;
    }
    if (following) {
      cancelSubscribeMotion(followKey(target));
      unfollow.mutate({ target }, { onError: () => toastRefused(target) });
      analytics.onCalendarUnfollowed({ type: target.type, source, ...(own && { is_owner: true as const }) });
      return;
    }
    subscribe(event, { target, name, calendar, own: !!own });
  };

  return { following, toggle };
}
