'use client';

import clsx from 'clsx';

import type { IMember } from '@/types/members.types';

import { Badge } from '@/components/common/Badge';
import { MemberCardBase } from '@/components/page/team-details/TeamMembers/components/MemberCardBase';
import { SkillsList } from '@/components/page/team-details/TeamMembers/components/SkillsList/SkillsList';
import { memberSkillTags } from '@/utils/member/memberSkillTags';
import card from '@/components/page/team-details/TeamMembers/components/TeamMembersView/components/TeamMembersViewCard/TeamMembersViewCard.module.scss';

import { MOCK_TEAM, type MockMember } from './mocks';
import s from './TeamAdminRequest.module.scss';

/**
 * COPY-SIMPLIFY of production's TeamMembersViewCard: same classes and structure, no link
 * navigation. One deliberate addition: a "Team admin" Badge. It shows only to
 * viewers who can edit the team: the public sees a plain member, because team admin is
 * not a public role.
 */
export function MemberRow({
  member,
  showBorder,
  hasEditAccess,
  showAdminBadge,
  onEdit,
}: {
  member: MockMember;
  showBorder: boolean;
  hasEditAccess: boolean;
  /** A team admin, and the viewer can edit the team (the public never sees it). */
  showAdminBadge: boolean;
  onEdit: () => void;
}) {
  const m = member as unknown as IMember;
  return (
    <div className={card.root}>
      <MemberCardBase
        member={m}
        teamId={MOCK_TEAM.id}
        className={clsx(card.member, { [card.memberBorder]: showBorder })}
      >
        {showAdminBadge && <Badge variant="brand">Team admin</Badge>}
        <div className={card.skills}>
          <SkillsList skills={memberSkillTags(m)} />
        </div>
        <div className={card.actionIcon}>
          {hasEditAccess ? (
            <button type="button" className={card.editButton} aria-label={`Edit ${member.name}`} onClick={onEdit}>
              <img className={card.edit} loading="lazy" src="/icons/edit-chat.svg" alt="" />
            </button>
          ) : (
            <img loading="lazy" alt="" src="/icons/right-arrow-gray.svg" height={16} width={16} />
          )}
        </div>
      </MemberCardBase>
    </div>
  );
}

/** A request row for the reviewer: the same card, with Approve / Decline in the action slot. */
export function RequestRow({
  member,
  children,
}: {
  member: MockMember;
  /** The Approve / Decline buttons. */
  children: React.ReactNode;
}) {
  const m = member as unknown as IMember;
  return (
    <div className={s.requestRow}>
      <MemberCardBase member={m} teamId={MOCK_TEAM.id} className={card.member}>
        <div className={s.requestActions}>{children}</div>
      </MemberCardBase>
    </div>
  );
}
