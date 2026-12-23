import { useMutation, useQueryClient } from '@tanstack/react-query';
import { customFetch } from '@/utils/fetch-wrapper';
import { MembersQueryKeys } from '@/services/members/constants';
import { toast } from '@/components/core/ToastContainer';
import {
  CalendarUpdateEmailsSetting,
  calendarUpdateEmailsSettingUrl,
} from '@/services/members/hooks/useGetCalendarUpdateEmailsSetting';

interface MutationParams {
  uid: string;
  calendarUpdateEmailsEnabled: boolean;
}

export const CALENDAR_UPDATE_EMAILS_SAVE_ERROR = "Couldn't update your calendar updates setting. Please try again.";

async function mutation({ uid, calendarUpdateEmailsEnabled }: MutationParams) {
  const response = await customFetch(
    calendarUpdateEmailsSettingUrl(uid),
    {
      method: 'PUT',
      body: JSON.stringify({ calendarUpdateEmailsEnabled }),
      // customFetch adds no Content-Type of its own; without it the body is not parsed as JSON.
      headers: {
        'Content-Type': 'application/json',
      },
    },
    true,
  );

  if (!response?.ok) {
    throw new Error('Failed to update calendar update emails setting');
  }

  return (await response.json()) as CalendarUpdateEmailsSetting;
}

export function useUpdateCalendarUpdateEmailsSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: mutation,
    onMutate: async ({ uid, calendarUpdateEmailsEnabled }: MutationParams) => {
      const queryKey = [MembersQueryKeys.GET_CALENDAR_UPDATE_EMAILS, uid];
      await queryClient.cancelQueries({ queryKey });

      const prev = queryClient.getQueryData<CalendarUpdateEmailsSetting | null>(queryKey);

      queryClient.setQueryData<CalendarUpdateEmailsSetting>(queryKey, (old) => ({
        ...old,
        calendarUpdateEmailsEnabled,
      }));

      return { prev };
    },
    onError: (_error, { uid }, context) => {
      if (context?.prev) {
        queryClient.setQueryData([MembersQueryKeys.GET_CALENDAR_UPDATE_EMAILS, uid], context.prev);
      }
      toast.error(CALENDAR_UPDATE_EMAILS_SAVE_ERROR);
    },
    onSettled: (_data, _error, { uid }) => {
      queryClient.invalidateQueries({
        queryKey: [MembersQueryKeys.GET_CALENDAR_UPDATE_EMAILS, uid],
      });
    },
  });
}
