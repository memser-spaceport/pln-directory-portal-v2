import { IMember } from '@/types/members.types';

import { useCreateTimeRequest } from '@/services/time-requests/hooks/useCreateTimeRequest';

import { toast } from '@/components/core/ToastContainer';

import { getFirstName } from '../../utils/getFirstName';

interface Input {
  member: IMember;
  onSent: () => void;
}

export function useSendTimeRequest(input: Input) {
  const { member, onSent } = input;
  const { mutate, isPending } = useCreateTimeRequest();

  const send = (message: string) => {
    mutate(
      { targetMemberUid: member.id, message },
      {
        onSuccess: () => {
          toast.success(`Request sent. We emailed ${getFirstName(member.name)} — they'll reply to you directly.`);
          onSent();
        },
        onError: (error) => toast.error(error.message),
      },
    );
  };

  return { send, isPending };
}
