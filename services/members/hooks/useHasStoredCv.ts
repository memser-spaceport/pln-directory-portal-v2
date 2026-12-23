import { useStoredCv } from '@/services/members/hooks/useStoredCv';

/**
 * Whether this member has a CV: `null` when we could not find out, `undefined` while we are still asking.
 *
 * `isFetched`, not `isLoading`: React Query reports a failed request as loading again on its next refetch, and what is
 * already on screen must not go away then. A request that will not be sent (no session) is an answer too.
 */
export function useHasStoredCv(uid: string | undefined): boolean | null | undefined {
  const { data, isFetched, fetchStatus } = useStoredCv(uid);
  if (data !== undefined) return Boolean(data);
  return isFetched || fetchStatus === 'idle' ? null : undefined;
}

/** The button to the profile. It says nothing about a CV we do not know about. */
export const profileActionLabel = (hasCv: boolean | null) =>
  hasCv === null ? 'Update profile' : hasCv ? 'Keep your profile up to date' : 'Add your CV';
