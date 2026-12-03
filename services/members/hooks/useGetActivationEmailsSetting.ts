import { useQuery } from '@tanstack/react-query';
import { customFetch } from '@/utils/fetch-wrapper';
import { MembersQueryKeys } from '@/services/members/constants';

/**
 * A member's activation emails setting (LAB-3506): the suggested-action emails
 * that "Stop these emails" turns off. `true` means "send them".
 */
export interface ActivationEmailsSetting {
  memberUid?: string;
  activationEmailsEnabled: boolean;
}

export const activationEmailsSettingUrl = (uid: string) =>
  `${process.env.DIRECTORY_API_URL}/v1/notification/settings/${uid}/activation-emails`;

async function fetcher(uid: string | undefined): Promise<ActivationEmailsSetting | null> {
  if (!uid) {
    return null;
  }

  const response = await customFetch(activationEmailsSettingUrl(uid), { method: 'GET' }, true);

  if (!response?.ok) {
    throw new Error('Failed to fetch activation emails setting');
  }

  return await response.json();
}

export function useGetActivationEmailsSetting(uid: string | undefined) {
  return useQuery({
    queryKey: [MembersQueryKeys.GET_ACTIVATION_EMAILS, uid],
    queryFn: () => fetcher(uid),
    enabled: !!uid,
  });
}
