'use client';

import {
  InfiniteData,
  useInfiniteQuery,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from '@/components/core/ToastContainer';
import { usePlaaFeedbackAnalytics } from '@/analytics/plaa-feedback.analytics';
import { feedbackApi } from './feedback.api';
import {
  CreateFeedbackInput,
  FeedbackItem,
  FeedbackListParams,
  FeedbackListResponse,
  FeedbackMe,
  FeedbackStatus,
  FeedbackType,
  RoadmapResponse,
} from './feedback.types';

export const FeedbackQueryKeys = {
  ME: 'plaa-feedback-me',
  LIST: 'plaa-feedback-list',
  ITEM: 'plaa-feedback-item',
  ROADMAP: 'plaa-feedback-roadmap',
  TRIAGE: 'plaa-feedback-triage',
  COMMENTS: 'plaa-feedback-comments',
} as const;

const VIEWER_SPECIFIC = { staleTime: 0, gcTime: 0, refetchOnWindowFocus: false } as const;

const ROADMAP_API_MAX_PER_COLUMN = 50;

type Page<T> = { items: T[]; next_cursor: string | null };
type ListPages = InfiniteData<FeedbackListResponse, string | undefined>;

const toastError = (fallback: string) => (error: Error) =>
  toast.error(error instanceof Error && error.message ? error.message : fallback);

function usePaged<T>(queryKey: unknown[], fetchPage: (cursor?: string) => Promise<Page<T>>, enabled = true) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    enabled,
    ...VIEWER_SPECIFIC,
  });

  return {
    data: query.data ? { items: query.data.pages.flatMap((page) => page.items) } : undefined,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => void query.fetchNextPage(),
  };
}

export function useFeedbackMe() {
  return useQuery({ queryKey: [FeedbackQueryKeys.ME], queryFn: feedbackApi.me, ...VIEWER_SPECIFIC, retry: 1 });
}

export function useFeedbackList(params: FeedbackListParams) {
  return usePaged([FeedbackQueryKeys.LIST, params], (cursor) => feedbackApi.list({ ...params, cursor }));
}

export function useFeedbackItem(id: string | undefined) {
  return useQuery({
    queryKey: [FeedbackQueryKeys.ITEM, id],
    queryFn: () => feedbackApi.item(id as string),
    enabled: Boolean(id),
    ...VIEWER_SPECIFIC,
  });
}

export function useFeedbackRoadmap(enabled: boolean) {
  return useQuery({
    enabled,
    queryKey: [FeedbackQueryKeys.ROADMAP, ROADMAP_API_MAX_PER_COLUMN],
    queryFn: () => feedbackApi.roadmap(ROADMAP_API_MAX_PER_COLUMN),
    ...VIEWER_SPECIFIC,
  });
}

export function useFeedbackTriage(enabled: boolean) {
  return usePaged([FeedbackQueryKeys.TRIAGE], (cursor) => feedbackApi.triage(cursor), enabled);
}

export function useFeedbackComments(id: string | undefined) {
  return usePaged(
    [FeedbackQueryKeys.COMMENTS, id],
    (cursor) => feedbackApi.comments(id as string, cursor),
    Boolean(id),
  );
}

function useInvalidateBoard() {
  const queryClient = useQueryClient();
  return (id?: string) => {
    void queryClient.invalidateQueries({ queryKey: [FeedbackQueryKeys.LIST] });
    void queryClient.invalidateQueries({ queryKey: [FeedbackQueryKeys.ROADMAP] });
    void queryClient.invalidateQueries({ queryKey: [FeedbackQueryKeys.TRIAGE] });
    if (id) void queryClient.invalidateQueries({ queryKey: [FeedbackQueryKeys.ITEM, id] });
  };
}

export function useCreateFeedback() {
  const invalidate = useInvalidateBoard();
  return useMutation({
    mutationFn: (input: CreateFeedbackInput) => feedbackApi.create(input),
    onSuccess: () => {
      toast.success('Feedback submitted. Thank you.');
      invalidate();
    },
  });
}

type BoardUpdate = {
  id: string;
  title?: string;
  description?: string;
  importance?: string | null;
  link_url?: string | null;
};
type AdminChange = { id: string; type?: FeedbackType; title?: string; is_public?: boolean; removed?: boolean };
type StatusChange = {
  id: string;
  fromStatus: FeedbackStatus;
  toStatus: FeedbackStatus;
  note?: string;
  duplicateOfId?: string;
};

function useBoardMutation<V extends { id: string }, R>(
  mutationFn: (variables: V) => Promise<R>,
  errorMessage?: string,
  onDone?: (variables: V) => void,
) {
  const invalidate = useInvalidateBoard();
  return useMutation({
    mutationFn,
    onSuccess: (_data: R, variables: V) => {
      invalidate(variables.id);
      onDone?.(variables);
    },
    ...(errorMessage ? { onError: toastError(errorMessage) } : {}),
  });
}

export function useUpdateFeedback() {
  return useBoardMutation(({ id, ...body }: BoardUpdate) => feedbackApi.update(id, body));
}

export function useChangeStatus() {
  const analytics = usePlaaFeedbackAnalytics();
  return useBoardMutation(
    ({ id, toStatus, note, duplicateOfId }: StatusChange) =>
      feedbackApi.changeStatus(id, toStatus, note, duplicateOfId),
    'The status was not changed. Try again.',
    ({ fromStatus, toStatus, note }) => analytics.onStatusChanged(fromStatus, toStatus, Boolean(note)),
  );
}

export function useAdminUpdate() {
  return useBoardMutation(
    ({ id, ...body }: AdminChange) => feedbackApi.adminUpdate(id, body),
    'That change was not saved. Try again.',
  );
}

export function useRetryLinear() {
  return useBoardMutation(
    ({ id }: { id: string }) => feedbackApi.retryLinear(id),
    'The Linear retry did not start. Try again.',
  );
}

const VOTE_MUTATION_KEY = ['plaa-feedback-vote'];

export function useVotePending(itemId: string): boolean {
  return (
    useIsMutating({
      mutationKey: VOTE_MUTATION_KEY,
      predicate: (mutation) => (mutation.state.variables as FeedbackItem | undefined)?.id === itemId,
    }) > 0
  );
}

export function useVote() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateBoard();
  const analytics = usePlaaFeedbackAnalytics();

  return useMutation({
    mutationKey: VOTE_MUTATION_KEY,
    mutationFn: (item: FeedbackItem) =>
      item.has_voted ? feedbackApi.removeVote(item.id) : feedbackApi.addVote(item.id),

    onMutate: async ({ id, has_voted: voted }: FeedbackItem) => {
      const keys = [
        [FeedbackQueryKeys.LIST],
        [FeedbackQueryKeys.ROADMAP],
        [FeedbackQueryKeys.ITEM, id],
        [FeedbackQueryKeys.ME],
      ];
      await Promise.all(keys.map((queryKey) => queryClient.cancelQueries({ queryKey })));
      const previous = keys.flatMap((queryKey) => queryClient.getQueriesData({ queryKey }));
      const delta = voted ? -1 : 1;

      queryClient.setQueryData<FeedbackMe>([FeedbackQueryKeys.ME], (old) =>
        old
          ? {
              ...old,
              vote_budget: {
                ...old.vote_budget,
                used: Math.max(0, old.vote_budget.used + delta),
                remaining: Math.max(0, old.vote_budget.remaining - delta),
              },
            }
          : old,
      );

      const patch = (item: FeedbackItem): FeedbackItem =>
        item.id === id ? { ...item, has_voted: !voted, vote_count: item.vote_count + delta } : item;

      queryClient.setQueriesData<ListPages>({ queryKey: [FeedbackQueryKeys.LIST] }, (old) =>
        old ? { ...old, pages: old.pages.map((page) => ({ ...page, items: page.items.map(patch) })) } : old,
      );
      queryClient.setQueriesData<RoadmapResponse>({ queryKey: [FeedbackQueryKeys.ROADMAP] }, (old) =>
        old
          ? (Object.fromEntries(
              Object.entries(old).map(([column, items]) => [column, items.map(patch)]),
            ) as RoadmapResponse)
          : old,
      );
      queryClient.setQueryData<FeedbackItem>([FeedbackQueryKeys.ITEM, id], (old) => (old ? patch(old) : old));

      return { previous };
    },

    onError: (error, _item, context) => {
      toastError('Your vote was not saved. Try again.')(error);
      context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },

    onSuccess: (data, item) => {
      queryClient.setQueryData<FeedbackMe>([FeedbackQueryKeys.ME], (old) =>
        old ? { ...old, vote_budget: data.budget } : old,
      );
      analytics[item.has_voted ? 'onUnvoted' : 'onVoted'](item.type, item.status);
    },

    onSettled: (_data, _error, item) => invalidate(item.id),
  });
}

function useCommentMutation<V>(
  itemId: string,
  mutationFn: (variables: V) => Promise<unknown>,
  errorMessage: string,
  onDone?: () => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [FeedbackQueryKeys.COMMENTS, itemId] });
      void queryClient.invalidateQueries({ queryKey: [FeedbackQueryKeys.ITEM, itemId] });
      onDone?.();
    },
    onError: toastError(errorMessage),
  });
}

export function useAddComment(itemId: string, itemType?: FeedbackType) {
  const analytics = usePlaaFeedbackAnalytics();
  return useCommentMutation(
    itemId,
    (body: string) => feedbackApi.addComment(itemId, body),
    'Your comment was not posted. Try again.',
    () => itemType && analytics.onCommentPosted(itemType),
  );
}

export function useDeleteComment(itemId: string) {
  return useCommentMutation(
    itemId,
    (commentId: string) => feedbackApi.deleteComment(commentId),
    'The comment was not deleted. Try again.',
  );
}

export function useHideComment(itemId: string) {
  return useCommentMutation(
    itemId,
    ({ commentId, hidden }: { commentId: string; hidden: boolean }) => feedbackApi.hideComment(commentId, hidden),
    'That change was not saved. Try again.',
  );
}
