import { act, renderHook } from '@testing-library/react';

const updateTeam = jest.fn();
const revalidateTeamDetail = jest.fn();

jest.mock('js-cookie', () => ({
  get: () => JSON.stringify('token'),
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: jest.fn() }),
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
});
