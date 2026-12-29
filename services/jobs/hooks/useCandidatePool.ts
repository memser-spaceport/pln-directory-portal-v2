'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { JobsQueryKey } from '@/services/jobs/constants';
import {
  fetchCandidatePool,
  fetchCandidatePoolAccess,
  fetchCandidatesAnnouncement,
  reachOutToCandidate,
} from '@/services/jobs/candidate-pool.service';
import { getCookiesFromClient } from '@/utils/third-party.helper';

export function useCandidatePoolAccess() {
  const { authToken } = getCookiesFromClient();
  return useQuery({
    queryKey: [JobsQueryKey.CandidatePoolAccess],
    queryFn: ({ signal }) => fetchCandidatePoolAccess(signal),
    enabled: Boolean(authToken),
    staleTime: 60_000,
    retry: false,
  });
}

/**
 * One answer for the visit. A failed or slow read is not repeated: the modal then waits for the next page load, and
 * does not open in the middle of the member's work.
 */
export function useCandidatesAnnouncement(uid: string | undefined, enabled: boolean) {
  const queryClient = useQueryClient();
  const queryKey = [JobsQueryKey.CandidatesAnnouncement, uid];
  // A failed read is not repeated when `enabled` goes off and on again, e.g. on a page with no site chrome and back.
  const failed = queryClient.getQueryState(queryKey)?.status === 'error';
  return useQuery({
    queryKey,
    queryFn: fetchCandidatesAnnouncement,
    enabled: Boolean(uid) && enabled && !failed,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    retryOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useCandidatePool(enabled: boolean) {
  return useQuery({
    queryKey: [JobsQueryKey.CandidatePool],
    queryFn: ({ signal }) => fetchCandidatePool(signal),
    enabled,
    retry: false,
  });
}

export function useReachOutToCandidate() {
  return useMutation({
    mutationFn: ({ memberUid, message }: { memberUid: string; message: string }) =>
      reachOutToCandidate(memberUid, message),
  });
}
