import { useMutation, useQueryClient } from '@tanstack/react-query';
import { customFetch } from '@/utils/fetch-wrapper';
import { toast } from '@/components/core/ToastContainer';
import {
  applyCalendarEmailsChange,
  CalendarUpdateEmailsChange,
  CalendarUpdateEmailsSetting,
  calendarUpdateEmailsKey,
  calendarUpdateEmailsSettingUrl,
} from '@/services/members/hooks/useGetCalendarUpdateEmailsSetting';

interface MutationParams {
  uid: string;
  change: CalendarUpdateEmailsChange;
}

export const CALENDAR_UPDATE_EMAILS_SAVE_ERROR = "Couldn't update your event emails. Please try again.";

async function mutation({ uid, change }: MutationParams) {
  const response = await customFetch(
    calendarUpdateEmailsSettingUrl(uid),
    {
      method: 'PUT',
      body: JSON.stringify(change),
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

/** Saves a change to the member's calendar update emails (LAB-3751): shown at once, put back with a toast on failure. */
export function useUpdateCalendarUpdateEmailsSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: mutation,
    onMutate: async ({ uid, change }: MutationParams) => {
      const queryKey = calendarUpdateEmailsKey(uid);
      await queryClient.cancelQueries({ queryKey });

      const prev = queryClient.getQueryData<CalendarUpdateEmailsSetting | null>(queryKey);

      if (prev) {
        queryClient.setQueryData<CalendarUpdateEmailsSetting>(queryKey, applyCalendarEmailsChange(prev, change));
      }

      return { prev };
    },
    onError: (_error, { uid }, context) => {
      if (context?.prev) {
        queryClient.setQueryData(calendarUpdateEmailsKey(uid), context.prev);
      }
      toast.error(CALENDAR_UPDATE_EMAILS_SAVE_ERROR);
    },
    onSettled: (_data, _error, { uid }) => {
      queryClient.invalidateQueries({ queryKey: calendarUpdateEmailsKey(uid) });
    },
  });
}
