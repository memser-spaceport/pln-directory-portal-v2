'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCurrentUserStore } from '@/services/auth/store';
import { FeedbackStatus } from '@/services/plaa/feedback/feedback.types';
import {
  useAddComment,
  useAdminUpdate,
  useChangeStatus,
  useDeleteComment,
  useFeedbackComments,
  useFeedbackItem,
  useFeedbackMe,
  useHideComment,
  useRetryLinear,
  useUpdateFeedback,
  useVote,
} from '@/services/plaa/feedback/useFeedback';
import { usePlaaFeedbackAnalytics } from '@/analytics/plaa-feedback.analytics';
import FeedbackForm from './feedback-form';
import ItemDetail from './item-detail';
import FeedbackStyles from './feedback-styles';
import { ErrorState, LoadingRows } from './feedback-bits';

export default function ItemDetailContainer({ id }: { id: string }) {
  const analytics = usePlaaFeedbackAnalytics();
  const { data: me } = useFeedbackMe();
  const currentMemberUid = useCurrentUserStore((state) => state.currentUser?.uid);

  const itemQuery = useFeedbackItem(id);
  const commentsQuery = useFeedbackComments(id);

  const vote = useVote();
  const addComment = useAddComment(id);
  const deleteComment = useDeleteComment(id);
  const hideComment = useHideComment(id);
  const changeStatus = useChangeStatus();
  const retryLinear = useRetryLinear();
  const adminUpdate = useAdminUpdate();
  const update = useUpdateFeedback();
  const [editing, setEditing] = useState(false);

  if (itemQuery.isLoading) {
    return (
      <div className="fb-page">
        <LoadingRows rows={3} />
        <FeedbackStyles />
      </div>
    );
  }

  if (itemQuery.isError || !itemQuery.data) {
    return (
      <div className="fb-page">
        <ErrorState onRetry={() => itemQuery.refetch()} />
        <FeedbackStyles />
      </div>
    );
  }

  const item = itemQuery.data;

  return (
    <div className="fb-page">
      <Link href="/alignment-asset/feedback" className="fb-linkbtn">
        ← All feedback
      </Link>

      <ItemDetail
        item={item}
        comments={commentsQuery.data?.items ?? []}
        onLoadMoreComments={commentsQuery.hasMore ? commentsQuery.loadMore : undefined}
        loadingMoreComments={commentsQuery.isLoadingMore}
        isAdmin={me?.is_admin ?? false}
        currentMemberUid={currentMemberUid}
        commentPending={addComment.isPending}
        votesRemaining={me?.vote_budget.remaining}
        votePending={vote.isPending}
        onVote={() =>
          vote.mutate(
            { id: item.id, voted: item.has_voted },
            { onSuccess: () => analytics[item.has_voted ? 'onUnvoted' : 'onVoted'](item.type, item.status) },
          )
        }
        onComment={(body, onPosted) =>
          addComment.mutate(body, {
            onSuccess: () => {
              onPosted();
              analytics.onCommentPosted(item.type);
            },
          })
        }
        onDeleteComment={(commentId) => deleteComment.mutate(commentId)}
        onHideComment={(commentId, hidden) => hideComment.mutate({ commentId, hidden })}
        onMove={(toStatus: FeedbackStatus, note?: string, duplicateOfId?: string) =>
          changeStatus.mutate(
            { id: item.id, toStatus, note, duplicateOfId },
            { onSuccess: () => analytics.onStatusChanged(item.status, toStatus, Boolean(note)) },
          )
        }
        onRetryLinear={() => retryLinear.mutate(item.id)}
        onAdminUpdate={(change) => adminUpdate.mutate({ id: item.id, ...change })}
        onEdit={() => {
          update.reset();
          setEditing(true);
        }}
      />

      {editing && (
        <FeedbackForm
          editing={item}
          onClose={() => setEditing(false)}
          isSubmitting={update.isPending}
          submitError={update.error}
          onSubmit={(values) =>
            update.mutate(
              {
                id: item.id,
                title: values.title,
                description: values.description,
                importance: values.importance ?? null,
                link_url: values.link_url ?? null,
              },
              { onSuccess: () => setEditing(false) },
            )
          }
        />
      )}

      <FeedbackStyles />
    </div>
  );
}
