'use client';

import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { IMember } from '@/types/members.types';
import { ITeam } from '@/types/teams.types';

import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { memberSkillTags } from '@/utils/member/memberSkillTags';

import { useCurrentUserStore } from '@/services/auth/store';
import { hasTeamRight } from '@/utils/team/teamRights';
import { knowsTeamAdmin, marksForRole, teamRoleOf, type TeamRole } from '@/utils/team/teamRoles';

import { useOnSubmit } from '@/components/page/team-details/hooks/useOnSubmit';

import { DetailsSection } from '@/components/common/profile/DetailsSection';
import { EditFormControls } from '@/components/common/profile/EditFormControls';
import { EditFormMobileControls } from '@/components/page/member-details/components/EditFormMobileControls';
import ConfirmDialog from '@/components/core/ConfirmDialog/ConfirmDialog';

import { TrashIcon } from './icons';
import { TeamRoleSelect } from '../TeamRoleSelect';
import { MemberCardBase } from '../MemberCardBase';
import { SkillsList } from '../SkillsList/SkillsList';

import s from './TeamMembersEditMember.module.scss';

type FormData = {
  role: TeamRole;
};

interface Props {
  member: IMember;
  members: IMember[];
  team: ITeam;
  onClose: () => void;
}

export function TeamMembersEditMember(props: Props) {
  const { member, members, team, onClose } = props;

  const teamId = team.id;
  const memberTeam = member.teams?.find((t: ITeam) => t.id === teamId);
  const skills = memberSkillTags(member);

  const methods = useForm<FormData>({
    defaultValues: {
      role: teamRoleOf(memberTeam),
    },
  });

  const { currentUser } = useCurrentUserStore();
  const canGiveTeamAdmin = hasTeamRight(currentUser, teamId, 'giveTeamAdmin');
  const canMakeLead = hasTeamRight(currentUser, teamId, 'changeRoles');
  /* The rights can go while the form is open: then the dropdown is locked, and the hint says why. */
  const roleHint = !canGiveTeamAdmin
    ? 'Only a team lead or a directory admin can change roles.'
    : !canMakeLead
      ? 'Only a team lead or a directory admin can make a Team Lead.'
      : undefined;
  const offerTeamAdmin = knowsTeamAdmin(members.map((m) => m.teams?.find((t: ITeam) => t.id === teamId)));

  const { onSubmit: commonOnSubmit, isPending } = useOnSubmit(team, onClose);

  const [isOpenDelete, setIsOpenDelete] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  const onSubmit = async (formData: FormData) => {
    const teamMemberRoles = members.map((m) => {
      const mTeam = m.teams?.find((t: ITeam) => t.id === teamId);
      const isEditedMember = m.id === member.id;
      return {
        teamUid: teamId,
        memberUid: m.id,
        role: mTeam?.role || 'Contributor',
        teamLead: !!mTeam?.teamLead,
        mainTeam: !!mTeam?.mainTeam,
        ...(isEditedMember && { ...marksForRole(formData.role, mTeam), status: 'Update' as const }),
      };
    });

    await commonOnSubmit({ teamMemberRoles });
  };

  const onRemove = async () => {
    setIsRemoving(true);
    try {
      const teamMemberRoles = members.map((m) => {
        const mTeam = m.teams?.find((t: ITeam) => t.id === teamId);
        return {
          teamUid: teamId,
          memberUid: m.id,
          role: mTeam?.role || 'Contributor',
          teamLead: !!mTeam?.teamLead,
          mainTeam: !!mTeam?.mainTeam,
          ...(m.id === member.id && { status: 'Delete' as const }),
        };
      });

      await commonOnSubmit({ teamMemberRoles });

      setIsOpenDelete(false);
    } finally {
      setIsRemoving(false);
    }
  };

  const role = methods.watch('role');

  return (
    <FormProvider {...methods}>
      <form noValidate onSubmit={methods.handleSubmit(onSubmit)}>
        <EditFormControls title="Edit Team Member" onClose={onClose} isProcessing={isPending}>
          <DetailsSection
            classes={{
              root: s.section,
            }}
          >
            <MemberCardBase member={member} teamId={teamId}>
              <div className={s.skills}>
                <SkillsList skills={skills} />
              </div>
            </MemberCardBase>

            <div className={s.field}>
              <div className={s.fieldLabel}>Team Member</div>
              <div className={s.memberInput}>
                <img
                  className={s.memberInputAvatar}
                  src={member.profile || getDefaultAvatar(member.name)}
                  alt={member.name}
                  width={24}
                  height={24}
                />
                <span className={s.memberInputName}>{member.name}</span>
              </div>
            </div>

            <TeamRoleSelect
              id="team-role"
              label="Team role"
              value={role}
              onChange={(next) => methods.setValue('role', next, { shouldDirty: true })}
              offerTeamAdmin={offerTeamAdmin}
              offerTeamLead={canMakeLead}
              disabled={!canGiveTeamAdmin}
              description={roleHint}
            />

            <div className={s.divider} />

            <button className={s.removeButton} type="button" onClick={() => setIsOpenDelete(true)}>
              <TrashIcon />
              Remove Team Member
            </button>

            <ConfirmDialog
              title="Remove Team Member"
              desc="Are you sure you want to remove this member from the team?"
              isOpen={isOpenDelete}
              onClose={() => setIsOpenDelete(false)}
              onConfirm={onRemove}
              disabled={isRemoving}
              confirmTitle={isRemoving ? 'Processing...' : 'Remove'}
            />
          </DetailsSection>
        </EditFormControls>
        <EditFormMobileControls />
      </form>
    </FormProvider>
  );
}
