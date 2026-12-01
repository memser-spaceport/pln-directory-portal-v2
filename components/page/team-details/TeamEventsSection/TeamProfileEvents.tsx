'use client';

import type { TeamEvents } from '@/services/events/profile-events.service';
import { EVENTS_LOCAL_SUBMIT } from '@/utils/events-submit';
import { useCurrentUserStore } from '@/services/auth/store';

import { isTeamLeaderOrAdmin } from '../utils/isTeamLeaderOrAdmin';
import { useTeamProfileEvents } from './useTeamProfileEvents';
import { TeamEventsSection } from './TeamEventsSection';
import { AddTeamEventLink } from './components/AddTeamEventLink';

/**
 * The team page's Events section with its data (LAB-3219): the server's past list (design D5) until the signed-in
 * viewer's own read lands. Nothing at all when the team has no events, or when neither read could be loaded, unless
 * the viewer leads the team or is an admin: they get "Add event", which opens the LabOS event form.
 */
export function TeamProfileEvents({
  teamUid,
  teamName,
  serverEvents,
  isLoggedIn,
}: {
  teamUid: string;
  teamName: string;
  serverEvents?: TeamEvents | null;
  isLoggedIn: boolean;
}) {
  const events = useTeamProfileEvents({ teamUid, serverEvents, isLoggedIn });
  const { currentUser } = useCurrentUserStore();
  const canAddEvent = EVENTS_LOCAL_SUBMIT && isTeamLeaderOrAdmin(currentUser, teamUid);

  return (
    <TeamEventsSection teamName={teamName} {...events} headerAction={canAddEvent ? <AddTeamEventLink /> : undefined} />
  );
}
