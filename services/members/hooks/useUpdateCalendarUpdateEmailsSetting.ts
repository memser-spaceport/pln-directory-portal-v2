import { useMutation, useQueryClient } from '@tanstack/react-query';
import { customFetch } from '@/utils/fetch-wrapper';
import { toast } from '@/components/core/ToastContainer';
import {
  applyCalendarEmailsChange,
  CalendarEmailRow,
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

const SAVE_KEY = ['calendar-update-emails-save'] as const;

/**
 * The setting with what `change` touched put back as it was in `before`, and everything else as it is now. A later
 * choice for the same row is put back too; the caller applies the waiting saves again on top (N2).
 */
export function revertCalendarEmailsChange(
  now: CalendarUpdateEmailsSetting,
  before: CalendarUpdateEmailsSetting,
  change: CalendarUpdateEmailsChange,
): CalendarUpdateEmailsSetting {
  const touched = (row: CalendarEmailRow) =>
    change.all !== undefined || !!change.calendars?.some((c) => c.kind === row.kind && c.value === row.value);
  const was = (row: CalendarEmailRow) => before.calendars.find((r) => r.kind === row.kind && r.value === row.value);
  const switchTouched =
    change.calendarUpdateEmailsEnabled !== undefined || change.all === 'WEEKLY' || change.all === 'INSTANT';
  return {
    ...now,
    calendarUpdateEmailsEnabled: switchTouched ? before.calendarUpdateEmailsEnabled : now.calendarUpdateEmailsEnabled,
    calendars: now.calendars.map((row) =>
      touched(row) ? { ...row, frequency: was(row)?.frequency ?? row.frequency } : row,
    ),
  };
}

/**
 * Saves a change to the member's calendar update emails (LAB-3751): shown at once, put back with a toast on failure.
 * The saves run one at a time in the order chosen (one scope), so the last choice is the one that stays; the setting is
 * read again only after the last of them, so a finished save never shows an older value over one still being saved.
 */
export function useUpdateCalendarUpdateEmailsSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: SAVE_KEY,
    scope: { id: 'calendar-update-emails' },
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
    onError: (_error, variables, context) => {
      const { uid, change } = variables;
      const queryKey = calendarUpdateEmailsKey(uid);
      const now = queryClient.getQueryData<CalendarUpdateEmailsSetting | null>(queryKey);
      if (context?.prev && now) {
        // The saves still waiting were chosen after this one: show them again on top, in the order chosen, so a row
        // shows its latest pick while it is saved.
        const waiting = queryClient
          .getMutationCache()
          .findAll({ mutationKey: SAVE_KEY, status: 'pending', predicate: (m) => m.state.variables !== variables })
          .map((m) => m.state.variables as MutationParams | undefined)
          .filter((v): v is MutationParams => v?.uid === uid);
        queryClient.setQueryData(
          queryKey,
          waiting.reduce(
            (setting, v) => applyCalendarEmailsChange(setting, v.change),
            revertCalendarEmailsChange(now, context.prev, change),
          ),
        );
      }
      toast.error(CALENDAR_UPDATE_EMAILS_SAVE_ERROR);
    },
    onSettled: (_data, _error, variables) => {
      // Read again only when no other save is left. Count the others by their variables: a failed save is already
      // out of the running count here, a successful one is not.
      const others = queryClient.isMutating({
        mutationKey: SAVE_KEY,
        predicate: (m) => m.state.variables !== variables,
      });
      const { uid } = variables;
      if (others === 0) {
        queryClient.invalidateQueries({ queryKey: calendarUpdateEmailsKey(uid) });
      }
    },
  });
}
