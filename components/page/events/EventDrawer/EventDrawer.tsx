'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { formatDateForApi } from '@/components/core/UpdatesPanel/IrlGatheringModal/helpers';
import { useLoginRedirect } from '@/components/core/login/utils/loginRedirect';
import { useMyEvents } from '@/services/events/hooks/useEventSubmission';
import { EVENTS_LOCAL_SUBMIT, eventEditPath } from '@/utils/events-submit';
import { isAdminUser } from '@/utils/user/isAdminUser';
import { toast } from '@/components/core/ToastContainer';
import { useEventsAnalytics, type EventDrawerSource } from '@/analytics/events.analytics';
import { useIrlGoingAccess } from '@/services/access-control/hooks/useIrlGoingAccess';
import { useCurrentUserStore } from '@/services/auth/store';
import { EMPTY_PLANS, toEventDetail } from '@/services/events/event-drawer.mappers';
import { useMarkGoing, useRemoveGoing, useUpdateEventPlans } from '@/services/events/hooks/useEventDrawerMutations';
import { useEventAttendees, useEventDetail, useMyGatheringPlans } from '@/services/events/hooks/useEventDrawerQueries';
import { recordMemberSignal } from '@/services/member-signals/member-signals.service';
import { getMember } from '@/services/members.service';
import { MembersQueryKeys } from '@/services/members/constants';
import type { ITeam } from '@/types/teams.types';
import { SHOW_EVENT_DRAWER } from '@/utils/event-drawer';

import type { EventAttendeesState } from './AttendeesView';
import {
  EventDrawerView,
  type EventDrawerStatus,
  type EventDrawerStep,
  type EventGoingNotice,
  type EventPlansValues,
} from './EventDrawerView';

export interface EventDrawerProps {
  /** The event to show. `null` renders nothing, so a host can keep the element mounted. */
  eventUid: string | null;
  /** Where it was opened from, for analytics. */
  source: EventDrawerSource;
  /** `plans` opens on the "Add your plans" sub-view (the owner's "Edit details"), when the viewer is going. */
  initialStep?: EventDrawerStep;
  onClose: () => void;
  /** The drawer closed after the member said they are going. The host shows "<event> is on your profile." (D8). */
  onGoing?: (notice: EventGoingNotice) => void;
  /**
   * LAB-3361: the uids of the list the drawer was opened from, in its order. With more than one, and `onNavigate`,
   * the toolbar steps through them with previous / next.
   */
  sequence?: string[];
  /** Previous / next pressed: open that event (the host sets `eventUid` to it). */
  onNavigate?: (uid: string) => void;
  /**
   * The embed (LAB-3392), framed by another site: the drawer is signed out whoever is signed in (a framed page often
   * has no LabOS cookies, and the Embed dialog's preview must not show the member's own), there is no RSVP control
   * (LAB-3636), and nothing asks to sign in or opens the attendee list.
   */
  embed?: boolean;
}

/**
 * The event drawer (LAB-3216, option A; one event per drawer since LAB-3234): one IRL event as the PL events app draws
 * it, the going card, the gathering's links, and "Add your plans" (role, stay, topics). Behind
 * `NEXT_PUBLIC_SHOW_EVENT_DRAWER`: with the flag off it never mounts.
 *
 * Each host keeps its own `eventUid` state and renders `<EventDrawer eventUid={uid} … />` (design D2).
 */
export function EventDrawer(props: EventDrawerProps) {
  // The event previous / next stepped to: its drawer replaces the last one in place instead of sliding in again. A
  // step by pointer slides the new content in from its side (LAB-3649); a keyboard step is instant (`direction` null)
  // and puts focus on the same button of the new drawer (`focus`, LAB-3673).
  const [stepped, setStepped] = useState<{
    uid: string;
    direction: StepDirection | null;
    focus: StepDirection | null;
  } | null>(null);
  // LAB-3649: a host closes the drawer by dropping `eventUid`. The last event's drawer stays mounted, closed, until its
  // exit has played, then goes.
  const [leaving, setLeaving] = useState<string | null>(null);
  const [shownUid, setShownUid] = useState(props.eventUid);
  // Each open from the page counts: an event opened again while its last drawer is still leaving gets a new drawer
  // (its open is recorded again, `initialStep` applies again), not the leaving one back.
  const [opens, setOpens] = useState(0);
  if (props.eventUid !== shownUid) {
    setShownUid(props.eventUid);
    setLeaving(props.eventUid ? null : shownUid);
    // A drawer opened again starts afresh: it slides in, and no step of the last one replays.
    if (!props.eventUid) setStepped(null);
    else if (!shownUid) setOpens((n) => n + 1);
  }
  const uid = props.eventUid ?? leaving;
  if (!SHOW_EVENT_DRAWER || !uid) return null;
  const { onNavigate } = props;
  const steppedHere = stepped?.uid === uid ? stepped : null;
  return (
    <EventDrawerContainer
      key={`${uid}:${opens}`}
      {...props}
      eventUid={uid}
      open={!!props.eventUid}
      onExitComplete={() => setLeaving(null)}
      animateIn={!steppedHere}
      stepIn={steppedHere?.direction ?? null}
      focusStep={steppedHere?.focus ?? null}
      onNavigate={
        onNavigate &&
        ((uid, direction, keyboard) => {
          setStepped({ uid, direction: keyboard ? null : direction, focus: keyboard ? direction : null });
          onNavigate(uid);
        })
      }
    />
  );
}

type StepDirection = 'previous' | 'next';

function EventDrawerContainer({
  eventUid,
  source,
  initialStep,
  onClose,
  onGoing,
  sequence,
  onNavigate,
  embed = false,
  animateIn,
  stepIn,
  focusStep,
  open,
  onExitComplete,
}: Omit<EventDrawerProps, 'onNavigate'> & {
  eventUid: string;
  open: boolean;
  onExitComplete: () => void;
  animateIn: boolean;
  stepIn: StepDirection | null;
  focusStep: StepDirection | null;
  onNavigate?: (uid: string, direction: StepDirection, keyboard: boolean) => void;
}) {
  const { currentUser: signedInUser } = useCurrentUserStore();
  const currentUser = embed ? null : signedInUser;
  const viewerUid = currentUser?.uid ?? null;
  const analytics = useEventsAnalytics();
  const goToLogin = useLoginRedirect();

  // "Edit" is for the member who submitted the event and for a directory admin.
  const isAdmin = isAdminUser(currentUser);
  const mine = useMyEvents(EVENTS_LOCAL_SUBMIT && !!viewerUid && !isAdmin);
  const canEdit = EVENTS_LOCAL_SUBMIT && !!viewerUid && (isAdmin || !!mine.data?.some((item) => item.uid === eventUid));

  const detailQuery = useEventDetail(eventUid, { anonymous: embed });
  const event = useMemo(() => (detailQuery.data ? toEventDetail(detailQuery.data) : null), [detailQuery.data]);
  const locationUid = event?.gathering?.uid ?? null;

  const access = useIrlGoingAccess();
  const canMarkGoing = !!viewerUid && access.canWrite && !!locationUid;

  const plansQuery = useMyGatheringPlans(locationUid, canMarkGoing);
  const plans = canMarkGoing ? (plansQuery.data ?? (plansQuery.isError ? EMPTY_PLANS : null)) : null;

  const { data: member } = useQuery({
    queryKey: [MembersQueryKeys.GET_MEMBER, viewerUid, !!currentUser, viewerUid],
    queryFn: () =>
      getMember(
        viewerUid ?? '',
        { with: 'image,skills,location,teamMemberRoles.team' },
        !!currentUser,
        currentUser,
        true,
        true,
      ),
    enabled: canMarkGoing,
    select: (data) => data?.data?.formattedData,
  });
  const memberTeams: ITeam[] = Array.isArray(member?.teams) ? member.teams : [];
  const memberInfo = useMemo(
    () => ({
      teams: memberTeams,
      telegramHandle: (member?.telegramHandle as string | undefined) ?? null,
      officeHours: (member?.officeHours as string | undefined) ?? null,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [member],
  );

  const [attendeesOpen, setAttendeesOpen] = useState(false);
  const [search, setSearch] = useState('');
  // The search box (the shared SearchInput) waits until the member stops typing, so `search` is already debounced.
  const attendeesQuery = useEventAttendees({ locationUid, eventUid, search, enabled: attendeesOpen });
  const attendees: EventAttendeesState = {
    rows: attendeesQuery.data?.pages.flatMap((p) => p.rows) ?? [],
    isLoading: attendeesQuery.isLoading,
    isError: attendeesQuery.isError,
    hasNextPage: !!attendeesQuery.hasNextPage,
    isFetchingNextPage: attendeesQuery.isFetchingNextPage,
    fetchNextPage: () => void attendeesQuery.fetchNextPage(),
    search,
    onSearchChange: setSearch,
  };

  const markGoing = useMarkGoing();
  const removeGoing = useRemoveGoing();
  const updatePlans = useUpdateEventPlans();
  const saving = markGoing.isPending || removeGoing.isPending || updatePlans.isPending;

  const openedRef = useRef(false);
  useEffect(() => {
    if (openedRef.current) return;
    openedRef.current = true;
    analytics.onEventDrawerOpened({ eventUid, source });
    // A view inside another site's embed is no member's signal.
    if (!embed) recordMemberSignal({ action: 'view', entityType: 'event', entityId: eventUid });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const status: EventDrawerStatus = detailQuery.isError
    ? 'error'
    : detailQuery.data === null
      ? 'not-found'
      : !event || (!!viewerUid && access.isLoading)
        ? 'loading'
        : 'ready';

  const defaultDates = () => ({
    checkInDate: plans?.checkInDate || (event ? formatDateForApi(new Date(event.startDate)) : ''),
    checkOutDate: plans?.checkOutDate || (event ? formatDateForApi(new Date(event.endDate)) : ''),
  });

  const mainTeamUid = () =>
    plans?.teamUid || memberTeams.find((t) => t.mainTeam)?.id || currentUser?.leadingTeams?.[0] || null;

  const onYes = async () => {
    if (!event || !locationUid || !viewerUid) return false;
    const teamUid = mainTeamUid();
    try {
      await markGoing.mutateAsync({
        locationUid,
        payload: {
          memberUid: viewerUid,
          ...(teamUid ? { teamUid } : {}),
          telegramId: plans?.telegramId || memberInfo.telegramHandle || '',
          officeHours: plans?.officeHours || memberInfo.officeHours || '',
          reason: plans?.reason ?? '',
          topics: plans?.topics ?? [],
          additionalInfo: defaultDates(),
          events: [{ uid: event.uid, isHost: false, isSpeaker: false, isSponsor: false }],
        },
      });
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : 'Failed to save that you are going');
      return false;
    }
    analytics.onEventGoingMarked({ eventUid: event.uid, source });
    return true;
  };

  const onNotGoing = async () => {
    if (!event || !locationUid || !viewerUid) return false;
    try {
      await removeGoing.mutateAsync({ locationUid, memberUid: viewerUid, eventUids: [event.uid] });
    } catch {
      toast.error(`We couldn't mark you as not going to ${event.name}. Try again.`);
      return false;
    }
    analytics.onEventNotGoingMarked({ eventUid: event.uid });
    return true;
  };

  const onSave = async (values: EventPlansValues) => {
    if (!event || !locationUid) return false;
    const dates = values.dateRange
      ? { checkInDate: formatDateForApi(values.dateRange[0]), checkOutDate: formatDateForApi(values.dateRange[1]) }
      : defaultDates();
    try {
      await updatePlans.mutateAsync({
        locationUid,
        eventUid: event.uid,
        roles: values.roles,
        shared: {
          teamUid: values.teamUid,
          topics: values.topics,
          reason: values.reason,
          telegramId: values.telegramId,
          officeHours: values.officeHours,
          ...dates,
        },
      });
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : 'Failed to save your plans');
      return false;
    }
    analytics.onEventPlansSaved({ eventUid: event.uid, roles: values.roles });
    return true;
  };

  // Signed out, "Yes, I'm going" and the going count open the sign-in modal over the drawer, which stays open (LAB-3368,
  // LAB-3371), so a member who signs in is back on the same event. It used to close the drawer first (LAB-3271), but
  // on the All Events page the close rewrites the address and Next dropped the `#login` push, so no sign-in opened.
  // The embed never asks to sign in: inside another site's frame the sign-in can't keep the member (LAB-3392).
  const onSignIn = viewerUid || embed ? undefined : () => goToLogin();

  return (
    <EventDrawerView
      status={status}
      event={event}
      editHref={canEdit ? eventEditPath(eventUid) : undefined}
      canMarkGoing={canMarkGoing}
      viewerUid={viewerUid}
      plans={plans}
      member={memberInfo}
      attendees={attendees}
      initialStep={initialStep}
      saving={saving}
      onClose={onClose}
      onRetry={() => void detailQuery.refetch()}
      onAttendeesOpen={() => {
        setAttendeesOpen(true);
        analytics.onEventAttendeesOpened({ eventUid });
      }}
      onYes={onYes}
      onNotGoing={onNotGoing}
      onSave={onSave}
      onGoing={onGoing}
      onSignIn={onSignIn}
      embed={embed}
      sequence={sequence}
      animateIn={animateIn}
      stepIn={stepIn}
      focusStep={focusStep}
      open={open}
      onExitComplete={onExitComplete}
      onNavigate={
        onNavigate &&
        ((uid, direction, keyboard) => {
          analytics.onEventDrawerStepped({ eventUid: uid, direction, source });
          onNavigate(uid, direction, keyboard);
        })
      }
      onLinkCopied={() => analytics.onEventLinkCopied({ eventUid })}
      onHostLink={(kind) => analytics.onEventHostLinkClicked({ surface: 'drawer', kind, eventUid, source })}
    />
  );
}
