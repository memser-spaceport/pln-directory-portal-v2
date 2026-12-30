'use client';

import { useCallback, useMemo, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { FormSelect } from '@/components/form/FormSelect';
import { TEAM_ROLE_OPTIONS, type TeamRole } from '@/utils/team/teamRoles';

interface Props {
  /** The id of the input, one per row. No dots: it is also the field's name. */
  id: string;
  value: TeamRole;
  onChange: (role: TeamRole) => void;
  /** Off when the backend does not know the role (`knowsTeamAdmin`). */
  offerTeamAdmin: boolean;
  /** Off for a Team Admin, who may not make a lead. */
  offerTeamLead?: boolean;
  label?: string;
  /** The accessible name, for a row with no visible label. */
  ariaLabel?: string;
  description?: string;
  disabled?: boolean;
}

/** LAB-3816: Member, Team Admin or Team Lead. The one control for it on the team page and in Manage Teams. */
export function TeamRoleSelect(props: Props) {
  const { id, value, onChange, offerTeamAdmin, offerTeamLead = true, label, ariaLabel, description, disabled } = props;

  const options = useMemo(
    () =>
      TEAM_ROLE_OPTIONS.filter(
        ({ value }) => (offerTeamAdmin || value !== 'admin') && (offerTeamLead || value !== 'lead'),
      ),
    [offerTeamAdmin, offerTeamLead],
  );
  const selected = TEAM_ROLE_OPTIONS.find((option) => option.value === value);

  /* `FormSelect` reads its value from a form. This one holds only the select, so the settings page, which has no
     react-hook-form, can use it too. */
  const methods = useForm({ values: { [id]: selected } });

  /* The member cards clip their content, so the list opens in the body. In a modal <dialog> it opens in the dialog,
     which covers the body. */
  const [menuHost, setMenuHost] = useState<HTMLElement | null>(null);
  const findMenuHost = useCallback((node: HTMLDivElement | null) => {
    if (node) setMenuHost(node.closest('dialog') ?? document.body);
  }, []);

  return (
    <div ref={findMenuHost} style={{ width: '100%' }}>
      <FormProvider {...methods}>
        <FormSelect
          name={id}
          label={label}
          /* The visible label of `FormSelect` does not name its input. */
          aria-label={ariaLabel ?? label}
          description={description}
          placeholder="Select a role"
          backLabel={label ?? 'Team role'}
          options={options}
          disabled={disabled}
          menuPortalTarget={menuHost}
          /* The rows of the phone list do not wrap, and a description is longer than a phone is wide. */
          renderOption={({ label: name, description: text }) => (
            <>
              {name}
              <div style={{ whiteSpace: 'normal' }}>{text}</div>
            </>
          )}
          onChange={(option) => option && onChange(option.value as TeamRole)}
        />
      </FormProvider>
    </div>
  );
}
