'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { toast } from '@/components/core/ToastContainer';
import type { IUserInfo } from '@/types/shared.types';

import { JobsQueryKey } from '../constants';
import {
  canSeeTeamSubmissions,
  canSubmitRole,
  createSubmission,
  fetchSubmissionTeams,
  fetchSubmissionList,
  fetchSubmissionReviewTotal,
  isDirectoryAdmin,
  patchSubmission,
  setJobInactive,
  upsertSubmission,
  type JobSubmissionFields,
  type JobSubmissionItem,
  type JobSubmissionList,
  type JobSubmissionTeam,
} from '../job-submissions';

const enabledFor = (isLoggedIn: boolean) => isLoggedIn;

const asList = <T>(value: unknown): T[] => (Array.isArray(value) ? value : []);

export function useSubmissionTeams(isLoggedIn: boolean) {
  const query = useQuery({
    queryKey: [JobsQueryKey.SubmissionTeams],
    queryFn: fetchSubmissionTeams,
    enabled: enabledFor(isLoggedIn),
    staleTime: 60_000,
  });
  return {
    ...query,
    data: asList<JobSubmissionTeam>(query.data?.teams),
    /** LAB-3603 R2. `null` while loading, for an older API, or when the caller cannot submit for it. */
    primaryTeamUid: query.data?.primaryTeamUid ?? null,
  };
}

/**
 * Every private row the viewer can read, up to the page cap (LAB-3603). The In review views and their counts
 * come from this one list, so the board, the cards and the team page agree. The API decides which rows come back.
 *
 * The key holds the viewer's uid. A cache that one account filled never feeds another account's views.
 */
export function useJobSubmissions(isLoggedIn: boolean, viewerUid?: string | null) {
  const query = useQuery({
    queryKey: [JobsQueryKey.Submissions, viewerUid ?? null],
    // A wrapper: react-query passes its context as the first argument, and that is not a list filter.
    queryFn: () => fetchSubmissionList(),
    enabled: enabledFor(isLoggedIn),
    staleTime: 30_000,
  });
  const list = isLoggedIn ? query.data : undefined;
  return { ...query, data: asList<JobSubmissionItem>(list?.items), complete: list?.complete ?? true };
}

/**
 * LAB-3603 R7: the Directory Admin queue count from the API total. Asked only when the list stopped at the page
 * cap, so the usual case costs no extra request. `null`: use the list count and show it as a floor.
 */
export function useSubmissionReviewTotal(enabled: boolean, viewerUid?: string | null) {
  return useQuery({
    queryKey: [JobsQueryKey.Submissions, viewerUid ?? null, 'review-total'],
    queryFn: fetchSubmissionReviewTotal,
    enabled,
    staleTime: 30_000,
  });
}

export function useCanSubmitRole(user: IUserInfo | null | undefined, isLoggedIn: boolean, teamUid?: string) {
  const teams = useSubmissionTeams(isLoggedIn);
  return {
    canSubmit: canSubmitRole(user, teams.data ?? [], teamUid),
    canSeeSubmissions: teamUid ? canSeeTeamSubmissions(user, teams.data ?? [], teamUid) : false,
    teams: teams.data ?? [],
    primaryTeamUid: teams.primaryTeamUid,
    isAdmin: isDirectoryAdmin(user),
  };
}

const useRefreshRoles = () => {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: [JobsQueryKey.Submissions] });
    void client.invalidateQueries({ queryKey: [JobsQueryKey.List] });
  };
};

/**
 * Shows the status a write returned at once (LAB-3593).
 *
 * Without it, the row waited for the list read, and a stale read left
 * "Inactive" and "Bring back" on a role the API already showed as LIVE.
 * The invalidation after it still brings the list in line with the API.
 */
const useApplyWriteResult = () => {
  const client = useQueryClient();
  return (item: JobSubmissionItem | undefined) => {
    if (!item || typeof item !== 'object' || !item.uid || !item.status) return;
    client.setQueriesData<JobSubmissionList>({ queryKey: [JobsQueryKey.Submissions] }, (list) =>
      list && Array.isArray(list.items) ? { ...list, items: upsertSubmission(list.items, item) } : list,
    );
  };
};

export function useJobSubmissionActions() {
  const refresh = useRefreshRoles();
  const applyWriteResult = useApplyWriteResult();

  const create = useMutation({
    mutationFn: (input: { teamUid: string; fields: JobSubmissionFields }) =>
      createSubmission(input.teamUid, input.fields),
    onSuccess: (item) => {
      applyWriteResult(item);
      refresh();
    },
  });

  const edit = useMutation({
    mutationFn: (input: { item: JobSubmissionItem; fields: JobSubmissionFields }) => {
      if (!input.item.submissionUid) throw new Error('This role cannot be edited.');
      return patchSubmission(input.item.submissionUid, input.fields);
    },
    onSuccess: () => {
      refresh();
      toast.success('Role updated.');
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const decide = useMutation({
    mutationFn: (input: { item: JobSubmissionItem; status: 'APPROVED' | 'REJECTED' | 'OPEN' }) => {
      if (!input.item.submissionUid) throw new Error('This role cannot be reviewed.');
      return patchSubmission(input.item.submissionUid, { status: input.status });
    },
    onSuccess: (_data, input) => {
      refresh();
      toast.success(
        input.status === 'APPROVED'
          ? 'Role approved.'
          : input.status === 'OPEN'
            ? 'Role is in review again.'
            : 'Role rejected.',
      );
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const inactive = useMutation({
    mutationFn: (input: { jobUid: string; inactive: boolean }) => setJobInactive(input.jobUid, input.inactive),
    onSuccess: (data, input) => {
      applyWriteResult(data);
      refresh();
      toast.success(input.inactive ? 'Role is off the board.' : 'Role brought back.');
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return { create, edit, decide, inactive };
}
