import { isAdminUser } from '@/utils/user/isAdminUser';
import { useCurrentUserStore } from '@/services/auth/store';

/** The collections are shown to directory admins only while the team checks them on real data. */
export function useCanSeeDirectoryCollections(): boolean {
  const { currentUser } = useCurrentUserStore();

  return isAdminUser(currentUser);
}
