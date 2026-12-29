'use client';

import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import type { IMember } from '@/types/members.types';

import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { memberSkillTags } from '@/utils/member/memberSkillTags';
import { DetailsSection } from '@/components/common/profile/DetailsSection';
import { EditFormControls } from '@/components/common/profile/EditFormControls';
import { EditFormMobileControls } from '@/components/page/member-details/components/EditFormMobileControls';
import ConfirmDialog from '@/components/core/ConfirmDialog/ConfirmDialog';
import CustomToggle from '@/components/form/custom-toggle';
import { MemberCardBase } from '@/components/page/team-details/TeamMembers/components/MemberCardBase';
import { SkillsList } from '@/components/page/team-details/TeamMembers/components/SkillsList/SkillsList';
import { TrashIcon } from '@/components/page/team-details/TeamMembers/components/TeamMembersEditMember/icons';
import e from '@/components/page/team-details/TeamMembers/components/TeamMembersEditMember/TeamMembersEditMember.module.scss';

import { MOCK_TEAM, type MockMember } from './mocks';
import s from './TeamAdminRequest.module.scss';

/**
 * COPY-SIMPLIFY of production's TeamMembersEditMember: same markup and classes, no API save.
 * One deliberate change: production's "This member is a Team Lead" switch is now "This member is a
 * Team Admin" (no Team Lead, 2026-12-29).
 */
export function EditMember({
  member,
  isAdmin,
  canSetAdmin,
  onSave,
  onRemove,
  onClose,
}: {
  member: MockMember;
  isAdmin: boolean;
  /** Off on the viewer's own row: turning it off there would lock them out mid-edit. */
  canSetAdmin: boolean;
  onSave: (isAdmin: boolean) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const m = member as unknown as IMember;
  const methods = useForm<{ teamAdmin: boolean }>({ defaultValues: { teamAdmin: isAdmin } });
  const [confirmRemove, setConfirmRemove] = useState(false);
  const teamAdmin = methods.watch('teamAdmin');

  return (
    <FormProvider {...methods}>
      <form noValidate onSubmit={methods.handleSubmit((v) => onSave(v.teamAdmin))}>
        <EditFormControls title="Edit Team Member" onClose={onClose}>
          <DetailsSection classes={{ root: e.section }}>
            <MemberCardBase member={m} teamId={MOCK_TEAM.id}>
              <div className={e.skills}>
                <SkillsList skills={memberSkillTags(m)} />
              </div>
            </MemberCardBase>

            <div className={e.field}>
              <div className={e.fieldLabel}>Team Member</div>
              <div className={e.memberInput}>
                <img
                  className={e.memberInputAvatar}
                  src={getDefaultAvatar(member.name)}
                  alt={member.name}
                  width={24}
                  height={24}
                />
                <span className={e.memberInputName}>{member.name}</span>
              </div>
            </div>

            {canSetAdmin && (
              <div className={e.toggleRow}>
                <div className={s.toggleText}>
                  <span className={e.toggleLabel}>This member is a Team Admin</span>
                  <span className={s.toggleHint}>Can edit the team&apos;s profile and members.</span>
                </div>
                <div className={s.toggleSlot}>
                  <CustomToggle
                    id="team-admin-toggle"
                    name="team-admin-toggle"
                    checked={teamAdmin}
                    onChange={() => methods.setValue('teamAdmin', !teamAdmin, { shouldDirty: true })}
                  />
                </div>
              </div>
            )}

            <div className={e.divider} />

            <button className={e.removeButton} type="button" onClick={() => setConfirmRemove(true)}>
              <TrashIcon />
              Remove Team Member
            </button>

            <ConfirmDialog
              title="Remove Team Member"
              desc="Are you sure you want to remove this member from the team?"
              isOpen={confirmRemove}
              onClose={() => setConfirmRemove(false)}
              onConfirm={onRemove}
              confirmTitle="Remove"
            />
          </DetailsSection>
        </EditFormControls>
        <EditFormMobileControls />
      </form>
    </FormProvider>
  );
}
