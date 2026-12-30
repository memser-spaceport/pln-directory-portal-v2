import { useTransition } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';

import { ITeam } from '@/types/teams.types';

import { isJobReferEmailChanged } from '@/utils/team/isJobReferEmailChanged';
import { hasTeamRight } from '@/utils/team/teamRights';
import { useCurrentUserStore } from '@/services/auth/store';
import { MembersQueryKeys } from '@/services/members/constants';
import { updateTeam } from '@/services/teams.service';
import { revalidateTeamDetail } from '@/app/actions/teams.actions';
import { toast } from '@/components/core/ToastContainer';

const SAVE_FAILED = 'Team updated failed. Something went wrong, please try again later';

export function useOnSubmit(team: ITeam, toggleIsEditMode: () => void) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const { currentUser } = useCurrentUserStore();

  async function onSubmit(data: Record<string, unknown>) {
    const authToken = Cookies.get('authToken');

    if (!authToken || !team) {
      return;
    }

    const newData: Record<string, unknown> = {
      ...team,
      ...data,
    };
    delete newData.investorProfile;
    /* Only an address the viewer changed: every form here sends the whole team back (LAB-3818). */
    if (
      !hasTeamRight(currentUser, team.id, 'setApplicantEmail') ||
      !isJobReferEmailChanged(data.jobReferEmail, team.jobReferEmail)
    ) {
      delete newData.jobReferEmail;
    }

    const payload = {
      participantType: 'TEAM',
      referenceUid: team.id,
      uniqueIdentifier: team.name,
      newData,
    };

    try {
      const { isError, status, message } = await updateTeam(payload, JSON.parse(authToken), team.id);

      if (isError) {
        toast.error(((status === 403 || status === 409) && message) || SAVE_FAILED);
        /* The viewer's role may be gone: read it again, so the page hides what they may no longer do. */
        if (status === 403) {
          queryClient.invalidateQueries({ queryKey: [MembersQueryKeys.GET_MEMBER, currentUser?.uid] });
        }
        /* The list on the page is out of date: read it again and keep the form open. A 403 on a save of members can be
           that too: the edited member may have got a role that this viewer may not change. */
        if (status === 409 || (status === 403 && 'teamMemberRoles' in data)) {
          await revalidateTeamDetail();
          startTransition(() => router.refresh());
        }
        return;
      }

      toast.success('Team updated successfully');
      await revalidateTeamDetail();
      startTransition(() => {
        router.refresh();
        toggleIsEditMode();
      });
    } catch {
      toast.error(SAVE_FAILED);
    }
  }

  return { onSubmit, isPending };
}
