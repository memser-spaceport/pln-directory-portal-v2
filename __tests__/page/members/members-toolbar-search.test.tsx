import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { IUserInfo } from '@/types/shared.types';
import { useFilterStore } from '@/services/members/store';
import { useCurrentUserStore } from '@/services/auth/store';
import MembersToolbar from '@/components/page/members/members-toolbar';

jest.mock('@/analytics/members.analytics', () => ({ useMemberAnalytics: () => ({}) }));

const ADMIN = { uid: 'viewer', rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] } };
const SEARCHER = { uid: 'viewer', rbac: { effectivePermissions: [{ code: 'member.search.read' }] } };

const renderToolbar = () => render(<MembersToolbar searchParams={{}} totalMembers={42} userInfo={undefined} />);

describe('MembersToolbar search', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    act(() => useFilterStore.getState().setAllParams(new URLSearchParams()));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('writes what the viewer types to the members `search` param after the debounce', () => {
    act(() => useCurrentUserStore.getState().actions.setCurrentUser(ADMIN as unknown as IUserInfo));
    renderToolbar();

    fireEvent.change(screen.getByLabelText('Search members'), { target: { value: ' mira ' } });
    expect(useFilterStore.getState().params.get('search')).toBeNull();

    act(() => jest.advanceTimersByTime(700));

    expect(useFilterStore.getState().params.get('search')).toBe('mira');
    expect(useFilterStore.getState().params.get('searchBy')).toBeNull();
  });

  it('shows the field filled from the URL and empties it on Clear All', () => {
    act(() => useCurrentUserStore.getState().actions.setCurrentUser(ADMIN as unknown as IUserInfo));
    act(() => useFilterStore.getState().setAllParams(new URLSearchParams('search=ada')));
    renderToolbar();

    expect(screen.getByLabelText('Search members')).toHaveValue('ada');

    act(() => useFilterStore.getState().clearParams());

    expect(screen.getByLabelText('Search members')).toHaveValue('');
  });

  it('has no search field for a viewer who can search members but is not a directory admin', () => {
    act(() => useCurrentUserStore.getState().actions.setCurrentUser(SEARCHER as unknown as IUserInfo));
    renderToolbar();

    expect(screen.queryByLabelText('Search members')).not.toBeInTheDocument();
  });

  it('has no search field without directory admin access', () => {
    act(() =>
      useCurrentUserStore
        .getState()
        .actions.setCurrentUser({ uid: 'viewer', rbac: { effectivePermissions: [] } } as unknown as IUserInfo),
    );
    renderToolbar();

    expect(screen.queryByLabelText('Search members')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Members' })).toBeInTheDocument();
  });

  it('counts the URL filters in server HTML: roles, isInvestor, search and isRecent, not sort or other params', () => {
    render(
      <MembersToolbar
        searchParams={{
          roles: 'Founder|CTO',
          isInvestor: 'true',
          search: 'ada',
          isRecent: 'true',
          sort: 'Name,desc',
          utm_source: 'x',
        }}
        totalMembers={42}
        userInfo={undefined}
      />,
    );

    expect(document.querySelector('.filter-count')).toHaveTextContent('4');
  });
});
