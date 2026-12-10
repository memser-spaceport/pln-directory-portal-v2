import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { IUserInfo } from '@/types/shared.types';
import { useTeamFilterStore } from '@/services/teams';
import { useCurrentUserStore } from '@/services/auth/store';
import { TeamsToolbar } from '@/components/page/teams/TeamsToolbar';

jest.mock('@/analytics/teams.analytics', () => ({ useTeamAnalytics: () => ({}) }));

const SEARCHER = { uid: 'viewer', rbac: { effectivePermissions: [{ code: 'team.search.read' }] } };

const setUser = (user: unknown) =>
  act(() => useCurrentUserStore.getState().actions.setCurrentUser(user as unknown as IUserInfo));
const renderToolbar = () => render(<TeamsToolbar totalTeams={42} userInfo={undefined} />);

describe('TeamsToolbar search', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams()));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('writes what the viewer types to the teams `searchBy` param after the debounce', () => {
    setUser(SEARCHER);
    renderToolbar();

    fireEvent.change(screen.getByLabelText('Search teams'), { target: { value: ' labs ' } });
    expect(useTeamFilterStore.getState().params.get('searchBy')).toBeNull();

    act(() => jest.advanceTimersByTime(700));

    expect(useTeamFilterStore.getState().params.get('searchBy')).toBe('labs');
    expect(useTeamFilterStore.getState().params.get('search')).toBeNull();
  });

  it('shows the field filled from the URL and empties it on Clear All', () => {
    setUser(SEARCHER);
    act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams('searchBy=spark')));
    renderToolbar();

    expect(screen.getByLabelText('Search teams')).toHaveValue('spark');

    act(() => useTeamFilterStore.getState().clearParams());

    expect(screen.getByLabelText('Search teams')).toHaveValue('');
  });

  it('has no search field without the team search permission', () => {
    setUser({ uid: 'viewer', rbac: { effectivePermissions: [] } });
    renderToolbar();

    expect(screen.queryByLabelText('Search teams')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Teams' })).toBeInTheDocument();
  });
});
