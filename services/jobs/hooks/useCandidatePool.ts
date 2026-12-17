'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import { JobsQueryKey } from '@/services/jobs/constants';
import {
  fetchCandidatePool,
  fetchCandidatePoolAccess,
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
