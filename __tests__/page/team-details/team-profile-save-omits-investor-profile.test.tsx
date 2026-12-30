import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';

const updateTeam = jest.fn();
const revalidateTeamDetail = jest.fn();
const refresh = jest.fn();
const onAddressSaved = jest.fn();

const invalidateQueries = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => ({ invalidateQueries: (...args: unknown[]) => invalidateQueries(...args) }),
}));
jest.mock('js-cookie', () => ({
  get: () => JSON.stringify('token'),
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: () => refresh() }),
}));

jest.mock('@/services/teams.service', () => ({
  updateTeam: (...args: unknown[]) => updateTeam(...args),
}));

jest.mock('@/app/actions/teams.actions', () => ({
  revalidateTeamDetail: () => revalidateTeamDetail(),
}));

jest.mock('@/components/core/ToastContainer', () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock('@/analytics/teams.analytics', () => ({
  useTeamAnalytics: () => ({
    onTeamDetailContactSaveClicked: jest.fn(),
    onTeamDetailJobReferEmailSaved: (...args: unknown[]) => onAddressSaved(...args),
  }),
}));

import { MembersQueryKeys } from '@/services/members/constants';
import { toast } from '@/components/core/ToastContainer';
import { useCurrentUserStore } from '@/services/auth/store';
import { useOnSubmit } from '@/components/page/team-details/hooks/useOnSubmit';
import { TeamContactInfoEdit } from '@/components/page/team-details/TeamContactInfo/components/TeamContactInfoEdit';

const team = {
  id: 'team-1',
  name: 'Acme',
  shortDescription: 'Short',
  investorProfile: {
    uid: 'inv-1',
    investmentFocus: ['AI'],
    typicalCheckSize: '250000',
  },
} as any;

describe('team profile save', () => {
  beforeEach(() => {
    updateTeam.mockReset();
    revalidateTeamDetail.mockReset();
    refresh.mockReset();
    (toast.error as jest.Mock).mockReset();
    useCurrentUserStore.setState({ currentUser: null });
    updateTeam.mockResolvedValue({ isError: false });
    revalidateTeamDetail.mockResolvedValue(undefined);
  });

  it('does not send investorProfile when a team page form saves', async () => {
    const { result } = renderHook(() => useOnSubmit(team, jest.fn()));

    await act(async () => {
      await result.current.onSubmit({
        shortDescription: 'Edited',
        investorProfile: team.investorProfile,
      });
    });

    expect(updateTeam).toHaveBeenCalledTimes(1);
    expect(updateTeam.mock.calls[0][0].newData.shortDescription).toBe('Edited');
    expect(updateTeam.mock.calls[0][0].newData.investorProfile).toBeUndefined();
  });

  const save = async (data: Record<string, unknown> = { shortDescription: 'Edited' }) => {
    const close = jest.fn();
    const { result } = renderHook(() => useOnSubmit({ ...team, jobReferEmail: 'jobs@acme.test' }, close));
    await act(() => result.current.onSubmit(data));
    return close;
  };
  const sent = () => updateTeam.mock.lastCall[0].newData;

  it('leaves the applicant address out of a save by a Team Admin, who may not change it (LAB-3816)', async () => {
    useCurrentUserStore.setState({ currentUser: { uid: 'u1', adminTeams: ['team-1'] } });
    await save({ jobReferEmail: 'new@acme.test' });
    expect(sent()).not.toHaveProperty('jobReferEmail');

    useCurrentUserStore.setState({ currentUser: { uid: 'u1', leadingTeams: ['team-1'] } });
    await save({ jobReferEmail: 'new@acme.test' });
    expect(sent().jobReferEmail).toBe('new@acme.test');
  });

  it('sends the applicant address only when the lead changed it, and an emptied one as empty (LAB-3818)', async () => {
    useCurrentUserStore.setState({ currentUser: { uid: 'u1', leadingTeams: ['team-1'] } });
    await save();
    expect(sent()).toMatchObject({ shortDescription: 'Edited' });
    expect(sent()).not.toHaveProperty('jobReferEmail');

    await save({ website: 'acme.test', jobReferEmail: 'jobs@acme.test' });
    expect(sent()).toMatchObject({ website: 'acme.test' });
    expect(sent()).not.toHaveProperty('jobReferEmail');

    await save({ jobReferEmail: '' });
    expect(sent().jobReferEmail).toBe('');
  });

  describe('Contact Details form (LAB-3818)', () => {
    const contactTeam = {
      ...team,
      website: 'https://acme.test',
      contactMethod: 'Slack',
      jobReferEmail: 'jobs@acme.test',
    };
    const form = (address: string) => (
      <TeamContactInfoEdit team={{ ...contactTeam, jobReferEmail: address }} toggleIsEditMode={jest.fn()} />
    );
    const type = (name: string, value: string) =>
      fireEvent.change(document.querySelector(`[name="${name}"]`)!, { target: { value } });
    const saveForm = async () => {
      fireEvent.click(screen.getAllByRole('button', { name: /save/i })[0]);
      await waitFor(() => expect(updateTeam).toHaveBeenCalledTimes(1));
      await act(async () => {});
      return sent();
    };

    beforeEach(() => {
      onAddressSaved.mockReset();
      useCurrentUserStore.setState({ currentUser: { uid: 'u1', leadingTeams: ['team-1'] } });
    });

    it.each(['', 'jobs@acme.test'])(
      'leaves the address out when the team got another one while the form was open with "%s"',
      async (opened) => {
        const { rerender } = render(form(opened));
        rerender(form('talent@acme.test'));
        type('contactMethod', 'Discord');
        const newData = await saveForm();
        expect(newData.contactMethod).toBe('Discord');
        expect(newData).not.toHaveProperty('jobReferEmail');
        expect(onAddressSaved).not.toHaveBeenCalled();
      },
    );

    it('leaves out the same address with spaces around it', async () => {
      render(form('jobs@acme.test'));
      type('jobReferEmail', '  jobs@acme.test ');
      expect(await saveForm()).not.toHaveProperty('jobReferEmail');
      expect(onAddressSaved).not.toHaveBeenCalled();
    });

    it.each([
      ['new@acme.test', 'changed'],
      ['', 'cleared'],
    ])('sends the typed address "%s"', async (address, action) => {
      render(form('jobs@acme.test'));
      type('jobReferEmail', address);
      expect((await saveForm()).jobReferEmail).toBe(address);
      expect(onAddressSaved).toHaveBeenCalledWith({ teamUid: 'team-1', action });
    });
  });

  it('shows why the API refused, reads the members again after a 409 only, and keeps the form open', async () => {
    useCurrentUserStore.setState({ currentUser: { uid: 'u1', adminTeams: ['team-1'] } });
    updateTeam.mockResolvedValueOnce({ isError: true, status: 403, message: 'Only a team lead can' });
    let close = await save();
    expect(toast.error).toHaveBeenLastCalledWith('Only a team lead can');
    expect(refresh).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
    // The viewer's role may be gone, so their user info is read again.
    expect(invalidateQueries).toHaveBeenCalledTimes(1);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: [MembersQueryKeys.GET_MEMBER, 'u1'] });

    updateTeam.mockResolvedValueOnce({ isError: true, status: 409, message: 'The members have changed' });
    close = await save();
    expect(toast.error).toHaveBeenLastCalledWith('The members have changed');
    expect(invalidateQueries).toHaveBeenCalledTimes(1);
    expect(revalidateTeamDetail).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(close).not.toHaveBeenCalled();

    updateTeam.mockResolvedValueOnce({ isError: true, status: 500, message: 'Internal server error' });
    await save();
    expect(toast.error).toHaveBeenLastCalledWith(expect.stringContaining('Something went wrong'));
  });

  it('reads the members again after a 403 to a save of members: the edited one may have a new role', async () => {
    updateTeam.mockResolvedValueOnce({ isError: true, status: 403, message: 'Only a team lead can' });
    const close = jest.fn();
    const { result } = renderHook(() => useOnSubmit(team, close));
    await act(async () => {
      await result.current.onSubmit({ teamMemberRoles: [{ memberUid: 'mia', status: 'Delete' }] });
    });

    expect(toast.error).toHaveBeenLastCalledWith('Only a team lead can');
    expect(revalidateTeamDetail).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(close).not.toHaveBeenCalled();
  });
});
