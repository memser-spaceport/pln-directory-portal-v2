import { useCurrentUserStore } from '@/services/auth/store';
import type { IUserInfo } from '@/types/shared.types';

/** Signed in, but with no permissions list yet: a renewed session's user info has none until the API answers. */
export function useIsRoleUnknown(userInfo?: IUserInfo): boolean {
  const currentUser = useCurrentUserStore((state) => state.currentUser);
  const isEnrichedByApi = useCurrentUserStore((state) => state.isEnrichedByApi);
  const viewer = currentUser ?? userInfo;

  return !!viewer?.uid && !viewer.rbac?.effectivePermissions && !isEnrichedByApi;
}
