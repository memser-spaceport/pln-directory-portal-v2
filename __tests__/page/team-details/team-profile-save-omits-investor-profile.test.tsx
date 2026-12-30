import { act, renderHook } from '@testing-library/react';

const updateTeam = jest.fn();
const revalidateTeamDetail = jest.fn();
const refresh = jest.fn();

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

import { toast } from '@/components/core/ToastContainer';
import { useCurrentUserStore } from '@/services/auth/store';
import { useOnSubmit } from '@/components/page/team-details/hooks/useOnSubmit';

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

  it('shows why the API refused, reads the members again after a 409 only, and keeps the form open', async () => {
    updateTeam.mockResolvedValueOnce({ isError: true, status: 403, message: 'Only a team lead can' });
    let close = await save();
    expect(toast.error).toHaveBeenLastCalledWith('Only a team lead can');
    expect(refresh).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();

    updateTeam.mockResolvedValueOnce({ isError: true, status: 409, message: 'The members have changed' });
    close = await save();
    expect(toast.error).toHaveBeenLastCalledWith('The members have changed');
    expect(revalidateTeamDetail).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(close).not.toHaveBeenCalled();

    updateTeam.mockResolvedValueOnce({ isError: true, status: 500, message: 'Internal server error' });
    await save();
    expect(toast.error).toHaveBeenLastCalledWith(expect.stringContaining('Something went wrong'));
  });
});
