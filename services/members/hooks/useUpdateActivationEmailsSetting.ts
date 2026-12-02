import { useMutation, useQueryClient } from '@tanstack/react-query';
import { customFetch } from '@/utils/fetch-wrapper';
import { MembersQueryKeys } from '@/services/members/constants';
import { toast } from '@/components/core/ToastContainer';
import {
  ActivationEmailsSetting,
  activationEmailsSettingUrl,
} from '@/services/members/hooks/useGetActivationEmailsSetting';

interface MutationParams {
  uid: string;
  activationEmailsEnabled: boolean;
}

export const ACTIVATION_EMAILS_SAVE_ERROR = "Couldn't update your suggested-action emails setting. Please try again.";

async function mutation({ uid, activationEmailsEnabled }: MutationParams) {
  const response = await customFetch(
    activationEmailsSettingUrl(uid),
    {
      method: 'PUT',
      body: JSON.stringify({ activationEmailsEnabled }),
      // customFetch adds no Content-Type of its own; without it the body is not parsed as JSON.
      headers: {
        'Content-Type': 'application/json',
      },
    },
    true,
  );

  if (!response?.ok) {
    throw new Error('Failed to update activation emails setting');
  }

  return (await response.json()) as ActivationEmailsSetting;
}

export function useUpdateActivationEmailsSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: mutation,
    onMutate: async ({ uid, activationEmailsEnabled }: MutationParams) => {
      const queryKey = [MembersQueryKeys.GET_ACTIVATION_EMAILS, uid];
      await queryClient.cancelQueries({ queryKey });

      const prev = queryClient.getQueryData<ActivationEmailsSetting | null>(queryKey);

      queryClient.setQueryData<ActivationEmailsSetting>(queryKey, (old) => ({
        ...old,
        activationEmailsEnabled,
      }));

      return { prev };
    },
    onError: (_error, { uid }, context) => {
      if (context?.prev) {
        queryClient.setQueryData([MembersQueryKeys.GET_ACTIVATION_EMAILS, uid], context.prev);
      }
      toast.error(ACTIVATION_EMAILS_SAVE_ERROR);
    },
    onSettled: (_data, _error, { uid }) => {
      queryClient.invalidateQueries({
        queryKey: [MembersQueryKeys.GET_ACTIVATION_EMAILS, uid],
      });
    },
  });
}
