'use client';

import { useMemo, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { IMember } from '@/types/members.types';
import { ITeam } from '@/types/teams.types';

import { useCurrentUserStore } from '@/services/auth/store';
import { hasTeamRight } from '@/utils/team/teamRights';
import { knowsTeamAdmin, marksForRole, type TeamRole } from '@/utils/team/teamRoles';
import { useAllMembers } from '@/services/members/hooks/useAllMembers';
import { useOnSubmit } from '@/components/page/team-details/hooks/useOnSubmit';

import { DetailsSection } from '@/components/common/profile/DetailsSection';
import { EditFormControls } from '@/components/common/profile/EditFormControls';
import { EditFormMobileControls } from '@/components/page/member-details/components/EditFormMobileControls';

import { TeamRoleSelect } from '../TeamRoleSelect';
import { MemberCardBase } from '../MemberCardBase';
import { useGetMemberOptions } from './hooks/useGetMemberOptions';
import { MemberMultiSelect, MemberOption } from './components/MemberMultiSelect';

import s from './TeamMembersAdd.module.scss';

type FormData = {
  newMembers: MemberOption[];
};

interface Props {
  members: IMember[];
  team: ITeam;
  toggleIsEditMode: () => void;
}

export function TeamMembersAdd(props: Props) {
  const { members, team, toggleIsEditMode } = props;

  const teamId = team.id;

  const methods = useForm<FormData>({
    defaultValues: { newMembers: [] },
  });

  const { onSubmit: commonOnSubmit, isPending } = useOnSubmit(team, toggleIsEditMode);

  const options = useGetMemberOptions({ members });
  const { data: allMembersResponse, isPending: isMembersPending } = useAllMembers();

  const allMembersMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const m of allMembersResponse?.data ?? []) {
      map.set(m.uid, m);
    }
    return map;
  }, [allMembersResponse?.data]);

  /* Someone else may have added one of the chosen people meanwhile (a 409 on save): they leave the choice. */
  const onTeam = new Set(members.map((member) => member.id));
  const notOnTeam = (options: MemberOption[]) => options.filter((option) => !onTeam.has(option.value));
  const selectedMembers = notOnTeam(methods.watch('newMembers'));

  const { currentUser } = useCurrentUserStore();
  const canGiveTeamAdmin = hasTeamRight(currentUser, teamId, 'giveTeamAdmin');
  const canMakeLead = hasTeamRight(currentUser, teamId, 'changeRoles');
  const offerTeamAdmin = knowsTeamAdmin(members.map((m) => m.teams?.find((t: ITeam) => t.id === teamId)));
  const [roles, setRoles] = useState<Record<string, TeamRole>>({});

  const onSubmit = async (formData: FormData) => {
    const newMembers = notOnTeam(formData.newMembers);
    if (newMembers.length === 0) {
      toggleIsEditMode();
      return;
    }

    const existingMemberRoles = members.map((member) => {
      const memberTeam = member.teams?.find((t: ITeam) => t.id === teamId);
      return {
        teamUid: teamId,
        memberUid: member.id,
        role: memberTeam?.role || 'Contributor',
        teamLead: !!memberTeam?.teamLead,
        mainTeam: !!memberTeam?.mainTeam,
      };
    });

    const newMemberRoles = newMembers.map((m) => ({
      teamUid: teamId,
      memberUid: m.value,
      role: 'Contributor',
      ...marksForRole(roles[m.value] ?? 'member'),
      status: 'Add' as const,
    }));

    await commonOnSubmit({
      teamMemberRoles: [...existingMemberRoles, ...newMemberRoles],
    });
  };

  return (
    <FormProvider {...methods}>
      <form noValidate onSubmit={methods.handleSubmit(onSubmit)}>
        <EditFormControls title="Add Member" onClose={toggleIsEditMode} isProcessing={isPending}>
          <DetailsSection>
            <MemberMultiSelect
              label="Select Team Members"
              placeholder="Search and select members"
              options={options}
              isLoading={isMembersPending}
              inviteReady={!!allMembersResponse?.data}
              value={selectedMembers}
              onChange={(val) => methods.setValue('newMembers', val, { shouldValidate: true, shouldDirty: true })}
            />

            {selectedMembers.length > 0 && (
              <div className={s.selectedList}>
                {selectedMembers.map((member) => {
                  const allMemberData = allMembersMap.get(member.value);
                  const role = allMemberData?.teamMemberRoles?.[0]?.role || '';

                  const memberObj = {
                    id: member.value,
                    name: member.label,
                    profile: member.image,
                    teams: [{ id: teamId, role }],
                  } as IMember;

                  return (
                    <div key={member.value} className={s.selectedCard}>
                      <MemberCardBase member={memberObj} teamId={teamId}>
                        {canGiveTeamAdmin && (
                          <div className={s.roleSelect}>
                            <TeamRoleSelect
                              id={`team-role-${member.value}`}
                              ariaLabel={`Team role of ${member.label}`}
                              value={roles[member.value] ?? 'member'}
                              onChange={(role) => setRoles((prev) => ({ ...prev, [member.value]: role }))}
                              offerTeamAdmin={offerTeamAdmin}
                              offerTeamLead={canMakeLead}
                            />
                          </div>
                        )}
                      </MemberCardBase>
                    </div>
                  );
                })}
              </div>
            )}
          </DetailsSection>
        </EditFormControls>
        <EditFormMobileControls />
      </form>
    </FormProvider>
  );
}
