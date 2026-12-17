import { PERMISSIONS } from '@/services/rbac/constants';

export function canViewPlaa(permissions: Set<string>) {
  return permissions.has(PERMISSIONS.PLAA.PERM_MEMBER) || permissions.has(PERMISSIONS.PLAA.PERM_ACCESS);
}

export function canBrowsePlaa(permissions: Set<string>) {
  return canViewPlaa(permissions) || permissions.has(PERMISSIONS.PLAA.PERM_GUEST);
}
