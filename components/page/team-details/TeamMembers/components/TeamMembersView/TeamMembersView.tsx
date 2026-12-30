'use client';

import isEmpty from 'lodash/isEmpty';
import { useRef } from 'react';
import { useRouter } from 'next/navigation';

import { IMember } from '@/types/members.types';
import { IUserInfo } from '@/types/shared.types';
import { ITeam } from '@/types/teams.types';

import { getAnalyticsUserInfo, getAnalyticsTeamInfo, getAnalyticsMemberInfo } from '@/utils/common.utils';

import { useTeamAnalytics } from '@/analytics/teams.analytics';

import Image from 'next/image';

import Modal from '@/components/core/modal';
import {
  NoDataBlock,
  HeaderActionBtn,
  DetailsSectionHeader,
  DetailsSectionGreyContentContainer,
} from '@/components/common/profile/DetailsSection';

import { canEditTeamMember, hasTeamRight } from '@/utils/team/teamRights';

import { teamRoleOf } from '@/utils/team/teamRoles';

import { useEditControl, useTeamEditAccess } from '@/components/page/team-details/TeamEditAccess';

import { AllMembers } from './components/AllMembers';
import { TeamMembersViewCard } from './components/TeamMembersViewCard';

import s from './TeamMembersView.module.scss';

interface Props {
  members: IMember[];
  team: ITeam | undefined;
  userInfo: IUserInfo | null;
  /** As the server knows it: `userInfo` is empty until the page has hydrated. */
  isLoggedIn: boolean;
  toggleIsEditMode: () => void;
  onEditMember: (member: IMember) => void;
}

const MEMBERS_TO_SHOW = 3;

const INVITE_SETTINGS_URL = '/settings/invite';

export function TeamMembersView(props: Props) {
  const { team, userInfo, isLoggedIn, members, toggleIsEditMode, onEditMember } = props;

  const teamId = team?.id;

  const analytics = useTeamAnalytics();
  const router = useRouter();
  const allMembersRef = useRef<HTMLDialogElement>(null);

  // LAB-3398 R7, LAB-3816: team leads, Team Admins and directory admins see Add New and Invite team member.
  const canManageMembers = hasTeamRight(userInfo, teamId, 'manageMembers');
  const { askToEdit } = useTeamEditAccess();
  const onAddNew = useEditControl(canManageMembers, toggleIsEditMode);
  const cardAccess = (member: IMember) => {
    const marks = member.teams?.find((t) => t.id === teamId);
    const role = teamRoleOf(marks);
    /* A member who may ask for access gets the pencils that a Team Admin would get (LAB-3817). */
    const mayAskAbout = !!askToEdit && member.id !== userInfo?.uid && role === 'member';
    return {
      hasEditAccess: canEditTeamMember(userInfo, teamId, marks) || mayAskAbout,
      /* Team Lead is public. Team Admin is for every signed-in viewer (LAB-3832, LAB-3742). */
      roleBadge: role === 'lead' || (role === 'admin' && isLoggedIn) ? role : undefined,
    };
  };

  const onEditClickHandler = (member: IMember) => (askToEdit ? askToEdit() : onEditMember(member));

  const onSeeAllClickHandler = () => {
    allMembersRef?.current?.showModal();
    analytics.onTeamDetailSeeAllMemberClicked(getAnalyticsTeamInfo(team), getAnalyticsUserInfo(userInfo));
  };

  const onMemberClickHandler = (member: IMember) => {
    analytics.onTeamDetailMemberClicked(
      getAnalyticsTeamInfo(team),
      getAnalyticsUserInfo(userInfo),
      getAnalyticsMemberInfo(member),
    );
  };

  const onCloseModal = () => {
    allMembersRef?.current?.close();
  };

  const membersCount = members?.length || 0;
  const noMembers = isEmpty(members);

  return (
    <>
      <DetailsSectionHeader title={noMembers ? 'Members' : `Members (${membersCount})`}>
        {onAddNew && (
          <div className={s.headerActions} data-testid="team-members-actions">
            <HeaderActionBtn onClick={onAddNew}>
              <Image loading="lazy" alt="add" src="/icons/add-blue.svg" height={16} width={16} />
              Add New
            </HeaderActionBtn>
            {canManageMembers && (
              <HeaderActionBtn onClick={() => router.push(INVITE_SETTINGS_URL)}>
                <Image loading="lazy" alt="" src="/icons/add-user-blue.svg" height={16} width={17} />
                Invite team member
              </HeaderActionBtn>
            )}
          </div>
        )}
      </DetailsSectionHeader>

      {noMembers ? (
        <DetailsSectionGreyContentContainer>
          <NoDataBlock>Add members associated with this team.</NoDataBlock>
        </DetailsSectionGreyContentContainer>
      ) : (
        <div className={s.membersList}>
          {members.slice(0, MEMBERS_TO_SHOW).map((member, index) => (
            <TeamMembersViewCard
              key={member.id ?? index}
              member={member}
              teamId={teamId || ''}
              showBorder={index < MEMBERS_TO_SHOW - 1}
              {...cardAccess(member)}
              onClick={onMemberClickHandler}
              onEdit={onEditClickHandler}
            />
          ))}
        </div>
      )}

      {membersCount > MEMBERS_TO_SHOW && (
        <div className={s.showAll} onClick={onSeeAllClickHandler}>
          Show All Members
        </div>
      )}

      <Modal modalRef={allMembersRef} onClose={onCloseModal}>
        <AllMembers
          members={members}
          teamId={teamId || ''}
          cardAccess={cardAccess}
          onCardClick={onMemberClickHandler}
          onEditMember={(member: IMember) => {
            allMembersRef?.current?.close();
            onEditClickHandler(member);
          }}
        />
      </Modal>
    </>
  );
}
