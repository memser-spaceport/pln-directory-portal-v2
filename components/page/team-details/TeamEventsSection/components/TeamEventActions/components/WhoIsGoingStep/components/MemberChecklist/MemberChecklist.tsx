import clsx from 'clsx';

import type { TeamEventAttendanceMember } from '@/services/events/team-event-attendance.types';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { Checkbox } from '@/components/common/Checkbox';
import ms from '@/components/page/team-details/TeamMembers/components/TeamMembersAdd/components/MemberMultiSelect/MemberMultiSelect.module.scss';

import s from './MemberChecklist.module.scss';

interface Props {
  teamName: string;
  members: TeamEventAttendanceMember[];
  checked: readonly string[];
  /** Checked and disabled: going with a role or an association, which this step doesn't remove. */
  lockedUids: readonly string[];
  viewerUid?: string;
  disabled: boolean;
  onToggle: (uid: string) => void;
}

export function MemberChecklist(props: Props) {
  const { teamName, members, checked, lockedUids, viewerUid, disabled, onToggle } = props;

  return (
    <ul className={s.memberList} aria-label={`Members of ${teamName}`}>
      {members.map((member) => {
        const isViewer = member.uid === viewerUid;
        const isDisabled = disabled || lockedUids.includes(member.uid);
        return (
          <li key={member.uid}>
            {/* As in MemberMultiSelect: the whole row toggles; the box itself stops the row's second toggle. */}
            <div
              className={clsx(ms.optionRow, s.memberRow, isDisabled && s.disabledRow)}
              onClick={() => !isDisabled && onToggle(member.uid)}
            >
              <span onClick={(e) => e.stopPropagation()} className={s.boxSlot}>
                <Checkbox
                  checked={checked.includes(member.uid)}
                  disabled={isDisabled}
                  onChange={() => onToggle(member.uid)}
                  classes={{ root: ms.checkbox }}
                  aria-label={isViewer ? `${member.name} (you)` : member.name}
                />
              </span>
              <img src={member.imageUrl || getDefaultAvatar(member.name)} alt="" className={ms.optionAvatar} />
              <span className={ms.optionLabel}>
                {member.name}
                {isViewer && <span className={s.you}> (you)</span>}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
