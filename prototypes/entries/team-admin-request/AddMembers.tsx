'use client';

import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import type { IMember } from '@/types/members.types';

import { DetailsSection } from '@/components/common/profile/DetailsSection';
import { EditFormControls } from '@/components/common/profile/EditFormControls';
import { EditFormMobileControls } from '@/components/page/member-details/components/EditFormMobileControls';
import CustomToggle from '@/components/form/custom-toggle';
import { MemberCardBase } from '@/components/page/team-details/TeamMembers/components/MemberCardBase';
import {
  MemberMultiSelect,
  type MemberOption,
} from '@/components/page/team-details/TeamMembers/components/TeamMembersAdd/components/MemberMultiSelect';
import a from '@/components/page/team-details/TeamMembers/components/TeamMembersAdd/TeamMembersAdd.module.scss';

import { MOCK_TEAM, type MockMember } from './mocks';

/**
 * COPY-SIMPLIFY of production's TeamMembersAdd: same markup and classes, mock people, no API save.
 * Deliberate change: the "Team Lead" switch is "Team Admin" (no Team Lead, 2026-12-29).
 */
export function AddMembers({
  candidates,
  onSave,
  onClose,
}: {
  /** Directory members who are not on the team yet. */
  candidates: MockMember[];
  onSave: (added: { member: MockMember; isAdmin: boolean }[]) => void;
  onClose: () => void;
}) {
  const methods = useForm<{ newMembers: MemberOption[] }>({ defaultValues: { newMembers: [] } });
  const [adminIds, setAdminIds] = useState<string[]>([]);
  const selectedIds = methods.watch('newMembers').map((o) => o.value);
  const selected = candidates.filter((c) => selectedIds.includes(c.id));

  const toggle = (id: string) =>
    setAdminIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <FormProvider {...methods}>
      <form
        noValidate
        onSubmit={methods.handleSubmit(() =>
          onSave(selected.map((member) => ({ member, isAdmin: adminIds.includes(member.id) }))),
        )}
      >
        <EditFormControls title="Add Member" onClose={onClose}>
          <DetailsSection>
            <MemberMultiSelect
              label="Select Team Members"
              placeholder="Search and select members"
              options={candidates.map((c) => ({ value: c.id, label: c.name }))}
              value={methods.watch('newMembers')}
              onChange={(val) => methods.setValue('newMembers', val, { shouldValidate: true, shouldDirty: true })}
            />

            {selected.length > 0 && (
              <div className={a.selectedList}>
                {selected.map((member) => (
                  <div key={member.id} className={a.selectedCard}>
                    <MemberCardBase member={member as unknown as IMember} teamId={MOCK_TEAM.id}>
                      <div className={a.teamLeadToggle}>
                        <span className={a.teamLeadLabel}>Team Admin</span>
                        <CustomToggle
                          id={`team-admin-${member.id}`}
                          name={`team-admin-${member.id}`}
                          checked={adminIds.includes(member.id)}
                          onChange={() => toggle(member.id)}
                        />
                      </div>
                    </MemberCardBase>
                  </div>
                ))}
              </div>
            )}
          </DetailsSection>
        </EditFormControls>
        <EditFormMobileControls />
      </form>
    </FormProvider>
  );
}
