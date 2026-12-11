import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { useFormContext } from 'react-hook-form';

/* LAB-3603 R2–R4: the submit form. Only team, title, category and description are required, and a new job
   starts on the viewer's primary team. The inputs are stubbed so the cases are about the form's rules. */

jest.mock('@/components/common/Modal', () => ({
  Modal: ({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) =>
    isOpen ? <div>{children}</div> : null,
}));
jest.mock('@/components/form/FormSelect', () => ({
  FormSelect: ({
    name,
    label,
    options,
  }: {
    name: string;
    label: string;
    options: { label: string; value: string }[];
  }) => {
    const { watch, setValue, formState } = useFormContext();
    const value = watch(name) as { value: string } | null;
    const error = formState.errors[name]?.message;
    return (
      <div data-testid={`select-${name}`} data-value={value?.value ?? ''}>
        <span>{label}</span>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setValue(name, option, { shouldValidate: true, shouldDirty: true })}
          >
            {`${name}:${option.value}`}
          </button>
        ))}
        {error && <span>{`${name} ${String(error)}`}</span>}
      </div>
    );
  },
}));
jest.mock('@/components/form/SkillsTagsInput', () => ({
  SkillsTagsInput: ({ selectLabel }: { selectLabel: string }) => <span>{selectLabel}</span>,
}));
jest.mock('@/components/form/FormEditor/FormEditor', () => ({
  FormEditor: ({ name }: { name: string }) => {
    const { setValue, formState } = useFormContext();
    const error = formState.errors[name]?.message;
    return (
      <>
        <button type="button" onClick={() => setValue(name, '<p>Build it.</p>', { shouldValidate: true })}>
          write description
        </button>
        {error && <span>{`${name} ${String(error)}`}</span>}
      </>
    );
  },
}));
jest.mock('@/components/form/FormField', () => ({
  FormField: ({ name, label }: { name: string; label: string }) => {
    const { register } = useFormContext();
    return <input aria-label={label} {...register(name)} />;
  },
}));
jest.mock('@/services/jobs/jobs.service', () => ({
  fetchJobsFilters: async () => ({ roleCategory: [{ value: 'Engineering' }], location: [] }),
}));
jest.mock('@/services/teams.service', () => ({ searchTeamsByName: async () => [] }));
jest.mock('@/analytics/jobs.analytics', () => ({
  useJobsAnalytics: () => ({ onJobSubmitFormOpened: jest.fn(), onJobSubmitFormSubmitted: jest.fn() }),
}));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => ({ uid: 'm1' }) }));
jest.mock('@/hooks/useIsLoggedIn', () => ({ useIsLoggedIn: () => true }));

let submitTeams = {
  teams: [
    { uid: 'a', name: 'Alpha' },
    { uid: 'b', name: 'Beta' },
  ],
  primaryTeamUid: 'b' as string | null,
};
const mutateAsync = jest.fn(async () => ({ uid: 'new' }));
jest.mock('@/services/jobs/hooks/useJobSubmissions', () => ({
  useCanSubmitRole: () => ({ ...submitTeams, canSubmit: true, canSeeSubmissions: true, isAdmin: false }),
  useJobSubmissionActions: () => ({
    create: { mutateAsync, isPending: false },
    edit: { mutateAsync: jest.fn(), isPending: false },
  }),
}));

import { SubmitRoleModal } from '@/components/page/jobs/SubmitRoleModal/SubmitRoleModal';
import { useSubmitRoleStore } from '@/services/jobs/job-submission-store';

const open = (fixedTeam: { uid: string; name: string } | null = null) =>
  act(() => useSubmitRoleStore.getState().actions.openCreate(fixedTeam));

beforeEach(() => {
  mutateAsync.mockClear();
  submitTeams = {
    teams: [
      { uid: 'a', name: 'Alpha' },
      { uid: 'b', name: 'Beta' },
    ],
    primaryTeamUid: 'b',
  };
  act(() => useSubmitRoleStore.getState().actions.close());
});

describe('SubmitRoleModal (LAB-3603)', () => {
  it('starts a multi-team member on the primary team', async () => {
    render(<SubmitRoleModal />);
    open();

    await waitFor(() => expect(screen.getByTestId('select-team')).toHaveAttribute('data-value', 'b'));
  });

  it('leaves the team empty when there is no primary team', async () => {
    submitTeams.primaryTeamUid = null;
    render(<SubmitRoleModal />);
    open();

    expect(await screen.findByTestId('select-team')).toHaveAttribute('data-value', '');
  });

  it('keeps a fixed team from the team page and asks no team', () => {
    render(<SubmitRoleModal />);
    open({ uid: 'a', name: 'Alpha' });

    expect(screen.queryByTestId('select-team')).not.toBeInTheDocument();
    expect(screen.getByText(/Posted as Alpha/)).toBeInTheDocument();
  });

  it('marks seniority, work mode and location as optional', () => {
    render(<SubmitRoleModal />);
    open();

    expect(screen.getByText('Seniority (optional)')).toBeInTheDocument();
    expect(screen.getByText('Work mode (optional)')).toBeInTheDocument();
    expect(screen.getByText('Location (optional)')).toBeInTheDocument();
  });

  it('shows the field errors on a press and sends nothing', async () => {
    submitTeams.primaryTeamUid = null;
    render(<SubmitRoleModal />);
    open();

    await userEvent.click(screen.getByRole('button', { name: 'Submit for review' }));

    expect(await screen.findByText('team Required')).toBeInTheDocument();
    expect(screen.getByText('roleCategory Required')).toBeInTheDocument();
    expect(screen.getByText('description Required')).toBeInTheDocument();
    expect(screen.queryByText(/seniority Required|workMode Required/)).not.toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('submits with only the four required fields', async () => {
    render(<SubmitRoleModal />);
    open();

    await userEvent.type(screen.getByLabelText('Role title'), 'Engineer');
    await userEvent.click(await screen.findByText('roleCategory:Engineering'));
    await userEvent.click(screen.getByText('write description'));
    await userEvent.click(screen.getByRole('button', { name: 'Submit for review' }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    expect(mutateAsync).toHaveBeenCalledWith({
      teamUid: 'b',
      fields: {
        roleTitle: 'Engineer',
        roleCategory: 'Engineering',
        seniority: null,
        workMode: null,
        location: [],
        descriptionHtml: '<p>Build it.</p>',
        applyUrl: null,
      },
    });
  });
});
