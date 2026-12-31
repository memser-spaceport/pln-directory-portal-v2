'use client';

import { useState } from 'react';
import { useToggle } from 'react-use';

import { IMember } from '@/types/members.types';
import { IUserInfo } from '@/types/shared.types';
import { ITeam } from '@/types/teams.types';

import { DetailsSection } from '@/components/common/profile/DetailsSection';
import { useAllMembers } from '@/services/members/hooks/useAllMembers';
import { canEditTeamMember, hasTeamRight } from '@/utils/team/teamRights';

import { TeamMembersView } from './components/TeamMembersView';
import { TeamMembersAdd } from './components/TeamMembersAdd';
import { TeamMembersEditMember } from './components/TeamMembersEditMember';
import { useCurrentUserStore } from '@/services/auth/store';

interface Props {
  members: IMember[] | undefined;
  team: ITeam | undefined;
  /** From the server, so the first HTML already has what every signed-in viewer sees. */
  isLoggedIn: boolean;
}

export function TeamMembers(props: Props) {
  const { team, isLoggedIn } = props;
  const members = props.members ?? [];
  const { currentUser: userInfo } = useCurrentUserStore();
  const [isAddMode, toggleIsAddMode] = useToggle(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const canManageMembers = hasTeamRight(userInfo, team?.id, 'manageMembers');
  /* Read from the list: the form closes on the new list (a 409 on save) when the member left the team meanwhile, or got
     a role that this viewer may not edit. When the viewer's own role is gone it stays, locked, and says why. */
  const editingMember = members.find(
    (member) =>
      member.id === editingMemberId &&
      (!canManageMembers ||
        canEditTeamMember(
          userInfo,
          team?.id,
          member.teams?.find((t) => t.id === team?.id),
        )),
  );
  /* Closed by the list: forget the member, or the form opens again by itself when the condition above changes back. */
  const isGone = !!editingMemberId && !editingMember;
  if (isGone) setEditingMemberId(null);

  // Prefetch all members so the multiselect is instant when entering edit mode, only for a viewer who gets Add New
  useAllMembers({ enabled: canManageMembers });

  const handleCloseEditMember = () => setEditingMemberId(null);

  if (editingMember) {
    return (
      <DetailsSection editView>
        <TeamMembersEditMember member={editingMember} members={members} team={team!} onClose={handleCloseEditMember} />
      </DetailsSection>
    );
  }

  return (
    <DetailsSection editView={isAddMode}>
      {isAddMode ? (
        <TeamMembersAdd members={members} team={team!} toggleIsEditMode={toggleIsAddMode} />
      ) : (
        <TeamMembersView
          team={team}
          members={members}
          userInfo={userInfo}
          isLoggedIn={isLoggedIn}
          toggleIsEditMode={() => {
            setEditingMemberId(null);
            toggleIsAddMode();
          }}
          onEditMember={(member) => setEditingMemberId(member.id)}
        />
      )}
    </DetailsSection>
  );
}
