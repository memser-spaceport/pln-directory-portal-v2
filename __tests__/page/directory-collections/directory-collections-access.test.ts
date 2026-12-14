import { act, renderHook } from '@testing-library/react';

import { IUserInfo } from '@/types/shared.types';
import { useCurrentUserStore } from '@/services/auth/store';
import { useCanSeeDirectoryCollections } from '@/components/page/DirectoryCollections/hooks/useCanSeeDirectoryCollections';

const withPermissions = (codes: string[]) =>
  ({ uid: 'u1', rbac: { effectivePermissions: codes.map((code) => ({ code })) } }) as unknown as IUserInfo;

const setUser = (user: IUserInfo | null) => act(() => useCurrentUserStore.getState().actions.setCurrentUser(user));

describe('useCanSeeDirectoryCollections', () => {
  it('lets a viewer with directory.admin.full see the collections', () => {
    setUser(withPermissions(['member.search.read', 'directory.admin.full']));

    expect(renderHook(() => useCanSeeDirectoryCollections()).result.current).toBe(true);
  });

  it.each([
    ['without the permission', withPermissions(['member.search.read', 'team.search.read'])],
    ['signed out', null],
  ])('hides them from a viewer %s', (_label, user) => {
    setUser(user);

    expect(renderHook(() => useCanSeeDirectoryCollections()).result.current).toBe(false);
  });
});
