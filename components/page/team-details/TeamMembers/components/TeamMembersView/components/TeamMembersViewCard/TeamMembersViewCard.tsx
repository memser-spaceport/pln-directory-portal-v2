import clsx from 'clsx';

import { IMember } from '@/types/members.types';

import { PAGE_ROUTES } from '@/utils/constants';
import { memberSkillTags } from '@/utils/member/memberSkillTags';
import { teamRoleLabel, type TeamRole } from '@/utils/team/teamRoles';

import { Badge } from '@/components/common/Badge';

import { MemberCardBase } from '../../../MemberCardBase';
import { SkillsList } from '../../../SkillsList/SkillsList';

import s from './TeamMembersViewCard.module.scss';

interface Props {
  member: IMember;
  teamId: string;
  showBorder: boolean;
  hasEditAccess: boolean;
  /** The role to say in words. The caller decides who may see it. */
  roleBadge?: TeamRole;
  onClick: (member: IMember) => void;
  onEdit: (member: IMember) => void;
}

export function TeamMembersViewCard(props: Props) {
  const { member, teamId, showBorder, hasEditAccess, roleBadge, onClick, onEdit } = props;

  return (
    <a target="_blank" className={s.root} onClick={() => onClick(member)} href={`${PAGE_ROUTES.MEMBERS}/${member?.id}`}>
      <MemberCardBase
        member={member}
        teamId={teamId}
        nameLeadFlag={roleBadge !== 'lead'}
        hideDefaultTitle
        className={clsx(s.member, {
          [s.memberBorder]: showBorder,
        })}
      >
        {roleBadge && (
          <Badge variant="brand" className={s.roleBadge}>
            {teamRoleLabel(roleBadge)}
          </Badge>
        )}
        <div className={s.skills}>
          <SkillsList skills={memberSkillTags(member)} />
        </div>

        <div className={s.actionIcon}>
          {hasEditAccess ? (
            <button
              type="button"
              className={s.editButton}
              aria-label={`Edit ${member.name || 'member'}`}
              onClick={(e) => {
                e.preventDefault();
                onEdit(member);
              }}
            >
              <img className={s.edit} loading="lazy" alt="" src="/icons/edit-chat.svg" />
            </button>
          ) : (
            <img loading="lazy" alt="goto" src="/icons/right-arrow-gray.svg" height={16} width={16} />
          )}
        </div>
      </MemberCardBase>
    </a>
  );
}
