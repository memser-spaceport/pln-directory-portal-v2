'use client';

import { useMemo } from 'react';

import type { TeamEvents } from '@/services/events/profile-events.service';
import { EVENTS_LOCAL_SUBMIT } from '@/utils/events-submit';
import { useCurrentUserStore } from '@/services/auth/store';

import { hasTeamRight } from '@/utils/team/teamRights';
import { useTeamProfileEvents } from './useTeamProfileEvents';
import { TeamEventsSection } from './TeamEventsSection';
import { TeamEventActions } from './components/TeamEventActions';

interface Props {
  teamUid: string;
  teamName: string;
  serverEvents?: TeamEvents | null;
  isLoggedIn: boolean;
}

/**
 * The team page's Events section with its data (LAB-3219): the server's past list (design D5) until the signed-in
 * viewer's own read lands. Nothing at all when the team has no events, or when neither read could be loaded, unless
 * the viewer leads the team or is an admin: they get "Submit event", which opens the LabOS event form, and "Add event",
 * which marks the team's members going to an existing event (LAB-3488).
 */
export function TeamProfileEvents(props: Props) {
  const { teamUid, teamName, serverEvents, isLoggedIn } = props;

  const events = useTeamProfileEvents({ teamUid, serverEvents, isLoggedIn });
  const { currentUser } = useCurrentUserStore();
  const canManage = hasTeamRight(currentUser, teamUid, 'manageAttendance');
  const upcomingUids = useMemo(() => new Set(events.upcoming.map((event) => event.uid)), [events.upcoming]);

  return (
    <TeamEventsSection
      teamName={teamName}
      {...events}
      headerAction={
        canManage ? (
          <TeamEventActions
            teamUid={teamUid}
            teamName={teamName}
            viewerUid={currentUser?.uid}
            excludeUids={upcomingUids}
            canSubmit={EVENTS_LOCAL_SUBMIT}
          />
        ) : undefined
      }
    />
  );
}
