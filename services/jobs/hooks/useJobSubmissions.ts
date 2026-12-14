'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { toast } from '@/components/core/ToastContainer';
import type { IUserInfo } from '@/types/shared.types';
import { useCurrentUserStore } from '@/services/auth/store';

import { JobsQueryKey } from '../constants';
import {
  canSeeTeamSubmissions,
  canSubmitRole,
  createSubmission,
  fetchSubmissionTeams,
  fetchSubmissionList,
  matchesSubmissionFilter,
  submissionListCount,
  isDirectoryAdmin,
  patchSubmission,
  setJobInactive,
  upsertSubmission,
  type JobSubmissionFields,
  type JobSubmissionItem,
  type JobSubmissionList,
  type JobSubmissionListFilter,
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
 * LAB-3603: every private list cache entry is scoped to one viewer. The uid comes from the store, which
 * `StoreInitializer` fills from the same cookie user the pages get, so reads and writes use one key.
 */
const useSubmissionsViewerUid = () => useCurrentUserStore((state) => state.currentUser?.uid ?? null);

/** All private list entries of one viewer. Writes and invalidation never reach past this prefix. */
export const submissionsViewerKey = (viewerUid: string | null) => [JobsQueryKey.Submissions, viewerUid] as const;

export const submissionsListKey = (viewerUid: string | null, filter: JobSubmissionListFilter = {}) =>
  [...submissionsViewerKey(viewerUid), filter.status ?? 'all', filter.teamUid ?? 'all'] as const;

const filterOfKey = (key: readonly unknown[]): JobSubmissionListFilter => ({
  status: key[2] === 'IN_REVIEW' ? 'IN_REVIEW' : undefined,
  teamUid: typeof key[3] === 'string' && key[3] !== 'all' ? key[3] : undefined,
});

/**
 * The shared private list: the first 100 rows, as on lab-2427. All jobs and the other statuses use it.
 * The In review views do not count from it; see `useReviewSubmissions`.
 */
export function useJobSubmissions(isLoggedIn: boolean) {
  const viewerUid = useSubmissionsViewerUid();
  const query = useQuery({
    queryKey: submissionsListKey(viewerUid),
    // A wrapper: react-query passes its context as the first argument, and that is not a list filter.
    queryFn: () => fetchSubmissionList({}, { maxPages: 1 }),
    enabled: enabledFor(isLoggedIn) && Boolean(viewerUid),
    staleTime: 30_000,
  });
  const list = isLoggedIn ? query.data : undefined;
  return { ...query, data: asList<JobSubmissionItem>(list?.items) };
}

/**
 * LAB-3603 R7, R8, R12: the In review rows, filtered by the API with `status=IN_REVIEW` and, for one team,
 * `teamUid`, before the page and the total. With no `teamUid` it is the board queue: every team for a Directory
 * Admin, the viewer's own teams for anyone else. The API decides the rows.
 */
export function useReviewSubmissions(
  isLoggedIn: boolean,
  { teamUid, enabled = true }: { teamUid?: string; enabled?: boolean } = {},
) {
  const viewerUid = useSubmissionsViewerUid();
  const filter: JobSubmissionListFilter = { status: 'IN_REVIEW', teamUid };
  const query = useQuery({
    queryKey: submissionsListKey(viewerUid, filter),
    queryFn: () => fetchSubmissionList(filter),
    enabled: enabledFor(isLoggedIn) && Boolean(viewerUid) && enabled,
    staleTime: 30_000,
  });
  const list = isLoggedIn ? query.data : undefined;
  return {
    ...query,
    data: asList<JobSubmissionItem>(list?.items),
    /** The reliable API total, else the rows read. `undefined` until the read ends. */
    count: submissionListCount(list),
  };
}

export function useCanSubmitRole(user: IUserInfo | null | undefined, isLoggedIn: boolean, teamUid?: string) {
  const teams = useSubmissionTeams(isLoggedIn);
  return {
    canSubmit: canSubmitRole(user, teams.data ?? [], teamUid),
    canSeeSubmissions: teamUid ? canSeeTeamSubmissions(user, teams.data ?? [], teamUid) : false,
    teams: teams.data ?? [],
    primaryTeamUid: teams.primaryTeamUid,
    isAdmin: isDirectoryAdmin(user),
    teamsReady: !isLoggedIn || isDirectoryAdmin(user) || Boolean(teams.isFetched || teams.isError),
  };
}

const useRefreshRoles = () => {
  const client = useQueryClient();
  const viewerUid = useSubmissionsViewerUid();
  return () => {
    void client.invalidateQueries({ queryKey: submissionsViewerKey(viewerUid) });
    void client.invalidateQueries({ queryKey: [JobsQueryKey.List] });
  };
};

/**
 * Shows the status a write returned at once (LAB-3593).
 *
 * Without it, the row waited for the list read, and a stale read left
 * "Inactive" and "Bring back" on a role the API already showed as LIVE.
 * The invalidation after it still brings the list in line with the API.
 *
 * LAB-3603: only the active viewer's entries change, and each entry keeps its own filter, so a row that
 * leaves In review also leaves the In review lists. Another account's cache is never written.
 */
const useApplyWriteResult = () => {
  const client = useQueryClient();
  const viewerUid = useSubmissionsViewerUid();
  return (item: JobSubmissionItem | undefined) => {
    if (!item || typeof item !== 'object' || !item.uid || !item.status || !viewerUid) return;
    for (const [key, list] of client.getQueriesData<JobSubmissionList>({ queryKey: submissionsViewerKey(viewerUid) })) {
      if (!list || !Array.isArray(list.items)) continue;
      const filter = filterOfKey(key);
      const items = upsertSubmission(list.items, item).filter((row) => matchesSubmissionFilter(row, filter));
      const delta = items.length - list.items.length;
      client.setQueryData<JobSubmissionList>(key, {
        ...list,
        items,
        total: typeof list.total === 'number' ? Math.max(0, list.total + delta) : list.total,
      });
    }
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
