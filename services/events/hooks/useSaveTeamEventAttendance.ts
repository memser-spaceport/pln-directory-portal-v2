import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { SaveTeamEventAttendanceInput } from '../team-event-attendance.types';
import { EventsQueryKeys } from '../constants';
import { saveTeamEventAttendance } from '../team-event-attendance.service';
import { invalidateEventDrawerQueries } from './useEventDrawerMutations';

export function useSaveTeamEventAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [EventsQueryKeys.SAVE_TEAM_EVENT_ATTENDANCE],
    mutationFn: (input: SaveTeamEventAttendanceInput) => saveTeamEventAttendance(input),
    onSettled: () => invalidateEventDrawerQueries(queryClient),
  });
}
