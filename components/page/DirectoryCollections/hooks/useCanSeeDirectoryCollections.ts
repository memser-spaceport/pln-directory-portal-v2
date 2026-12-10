import { useCurrentUserStore } from '@/services/auth/store';

import { DIRECTORY_COLLECTIONS_PERMISSION } from '../constants';

export function useCanSeeDirectoryCollections(): boolean {
  const { currentUser } = useCurrentUserStore();

  return !!currentUser?.rbac?.effectivePermissions.some((p) => p.code === DIRECTORY_COLLECTIONS_PERMISSION);
}
