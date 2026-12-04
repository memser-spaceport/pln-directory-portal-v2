import { useIsMutating } from '@tanstack/react-query';

import { EventsQueryKeys } from '../constants';

export function useIsSavingTeamEventAttendance(): boolean {
  return useIsMutating({ mutationKey: [EventsQueryKeys.SAVE_TEAM_EVENT_ATTENDANCE] }) > 0;
}
