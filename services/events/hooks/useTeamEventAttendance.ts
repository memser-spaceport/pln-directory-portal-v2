import { useQuery } from '@tanstack/react-query';

import type { TeamEventAttendanceTarget } from '../team-event-attendance.types';
import { EventsQueryKeys } from '../constants';
import { getTeamEventAttendance } from '../team-event-attendance.service';

interface Input extends TeamEventAttendanceTarget {
  enabled: boolean;
}

export function useTeamEventAttendance(input: Input) {
  const { teamUid, eventUid, enabled } = input;
  return useQuery({
    queryKey: [EventsQueryKeys.TEAM_EVENT_ATTENDANCE, teamUid, eventUid],
    queryFn: () => getTeamEventAttendance({ teamUid, eventUid }),
    enabled,
  });
}
