import { ChangeEvent, useEffect, useState } from 'react';

import { IMember } from '@/types/members.types';

import { EVENTS } from '@/utils/constants';
import type { TeamRole } from '@/utils/team/teamRoles';

import { SearchIcon } from './icons';
import { TeamMembersViewCard } from '../TeamMembersViewCard';

import s from './AllMembers.module.scss';

interface Props {
  members: IMember[];
  teamId: string;
  cardAccess: (member: IMember) => { hasEditAccess: boolean; roleBadge?: TeamRole };
  onCardClick: (member: IMember) => void;
  onEditMember: (member: IMember) => void;
}

export function AllMembers(props: Props) {
  const { teamId, members = [], cardAccess, onCardClick, onEditMember } = props;

  const [searchValue, setSearchValue] = useState('');
  /* Not a copy in state: the list also changes while this view stays, on an approved request (LAB-3817). */
  const allMembers = searchValue
    ? members.filter((member) => member?.name?.toLowerCase()?.includes(searchValue))
    : members;

  const onInputChangeHandler = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e?.target?.value?.toLowerCase());
  };

  useEffect(() => {
    document.addEventListener(EVENTS.TEAM_DETAIL_ALL_MEMBERS_CLOSE, (e: any) => {
      setSearchValue('');
    });
    document.removeEventListener(EVENTS.TRIGGER_LOADER, () => {});
  }, []);

  return (
    <div className={s.root}>
      <h2 className={s.title}>Members ({members?.length})</h2>
      <div className={s.searchBar}>
        <SearchIcon />
        <input
          value={searchValue}
          className={s.searchInput}
          placeholder="Search"
          name="name"
          autoComplete="off"
          onChange={onInputChangeHandler}
        />
      </div>

      <div className={s.divider} />

      <div className={s.members}>
        {allMembers?.map((member: IMember, index: number) => (
          <TeamMembersViewCard
            key={member.id ?? index}
            member={member}
            teamId={teamId}
            showBorder={index < allMembers.length - 1}
            {...cardAccess(member)}
            onClick={onCardClick}
            onEdit={onEditMember}
          />
        ))}
      </div>
    </div>
  );
}
