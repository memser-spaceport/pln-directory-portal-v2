'use client';

import { useQuery } from '@tanstack/react-query';

import { AccessControlQueryKeys } from '@/services/access-control/constants';
import { fetchMyAccess } from '@/services/access-control/access-control.service';
import { usePermissions } from '@/services/rbac/hooks/usePermissions';
import { canBrowsePlaa, canViewPlaa } from '@/services/rbac/utils/plaa/canViewPlaa';

export interface PlaaAccess {
  /** PLAA member: `plaa.member`, or the legacy `plaa.access`. */
  canView: boolean;
  /** Member or `plaa.guest`: may open the PLAA pages. */
  canBrowse: boolean;
  isLoading: boolean;
  isError: boolean;
}

export function usePlaaAccess(): PlaaAccess {
  const { permsSet, isLoading, isError } = usePermissions();
  const { data: lookupFailed = false } = useQuery({
    queryKey: [AccessControlQueryKeys.MY_ACCESS],
    queryFn: fetchMyAccess,
    enabled: false,
    select: (access) => access.memberUid === '',
  });
  const hasError = isError || lookupFailed;

  const settled = !isLoading && !hasError;
  return {
    canView: settled && canViewPlaa(permsSet),
    canBrowse: settled && canBrowsePlaa(permsSet),
    isLoading,
    isError: hasError,
  };
}
