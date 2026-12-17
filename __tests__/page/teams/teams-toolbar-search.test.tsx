import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { IUserInfo } from '@/types/shared.types';
import { useTeamFilterStore } from '@/services/teams';
import { useCurrentUserStore } from '@/services/auth/store';
import { TeamsToolbar } from '@/components/page/teams/TeamsToolbar';

const onTeamSearch = jest.fn();
jest.mock('@/analytics/teams.analytics', () => ({ useTeamAnalytics: () => ({ onTeamSearch }) }));

const ADMIN = { uid: 'viewer', rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] } };
const SEARCHER = { uid: 'viewer', rbac: { effectivePermissions: [{ code: 'team.search.read' }] } };

const setUser = (user: unknown) =>
  act(() => useCurrentUserStore.getState().actions.setCurrentUser(user as unknown as IUserInfo));
const renderToolbar = () => render(<TeamsToolbar totalTeams={42} userInfo={undefined} />);

describe('TeamsToolbar search', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    onTeamSearch.mockClear();
    act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams()));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('writes what the viewer types to the teams `searchBy` param after the debounce', () => {
    setUser(ADMIN);
    renderToolbar();

    fireEvent.change(screen.getByLabelText('Search teams'), { target: { value: ' labs ' } });
    expect(useTeamFilterStore.getState().params.get('searchBy')).toBeNull();

    act(() => jest.advanceTimersByTime(700));

    expect(useTeamFilterStore.getState().params.get('searchBy')).toBe('labs');
    expect(useTeamFilterStore.getState().params.get('search')).toBeNull();
  });

  it('sends the team search event once per applied search, as the rail search did', () => {
    setUser({ ...ADMIN, name: 'Viewer', email: 'viewer@example.com', roles: ['DIRECTORYADMIN'] });
    renderToolbar();

    fireEvent.change(screen.getByLabelText('Search teams'), { target: { value: 'labs' } });
    act(() => jest.advanceTimersByTime(700));

    expect(onTeamSearch).toHaveBeenCalledTimes(1);
    expect(onTeamSearch).toHaveBeenCalledWith('labs', {
      name: 'Viewer',
      email: 'viewer@example.com',
      roles: ['DIRECTORYADMIN'],
    });

    fireEvent.click(screen.getByLabelText('Clear search'));
    act(() => jest.advanceTimersByTime(700));

    expect(onTeamSearch).toHaveBeenCalledTimes(1);
  });

  it('sends no search event for a search that came with the URL', () => {
    setUser(ADMIN);
    act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams('searchBy=spark')));
    renderToolbar();
    act(() => jest.advanceTimersByTime(700));

    expect(onTeamSearch).not.toHaveBeenCalled();
  });

  it('shows the field filled from the URL and empties it on Clear All', () => {
    setUser(ADMIN);
    act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams('searchBy=spark')));
    renderToolbar();

    expect(screen.getByLabelText('Search teams')).toHaveValue('spark');

    act(() => useTeamFilterStore.getState().clearParams());

    expect(screen.getByLabelText('Search teams')).toHaveValue('');
  });

  it('has no search field for a viewer who can search teams but is not a directory admin', () => {
    setUser(SEARCHER);
    renderToolbar();

    expect(screen.queryByLabelText('Search teams')).not.toBeInTheDocument();
  });

  it('has no search field without directory admin access', () => {
    setUser({ uid: 'viewer', rbac: { effectivePermissions: [] } });
    renderToolbar();

    expect(screen.queryByLabelText('Search teams')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Teams' })).toBeInTheDocument();
  });
});
