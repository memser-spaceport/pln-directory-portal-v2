import { FeedbackStatus, STATUS_LABELS, VOTABLE_STATUSES } from '@/services/plaa/feedback/feedback.types';
import { formatTimeAgo } from '@/utils/formatTimeAgo';

export function isFeedbackBoardEnabled(): boolean {
  return process.env.NEXT_PUBLIC_PLAA_FEEDBACK_BOARD === 'true';
}

export const GOOGLE_FORM_URL = 'https://forms.gle/NAKxJ8RUqmUf9fmQ9';

export function feedbackNavTarget(): { url: string; isExternal: boolean } {
  return isFeedbackBoardEnabled()
    ? { url: '/alignment-asset/feedback', isExternal: false }
    : { url: GOOGLE_FORM_URL, isExternal: true };
}

export function canVote(status: FeedbackStatus): boolean {
  return VOTABLE_STATUSES.includes(status);
}

export function voteDisabledReason(status: FeedbackStatus): string {
  if (status === 'completed') return 'This one shipped. Voting is closed.';
  if (status === 'declined') return "This one won't be built. Voting is closed.";
  if (status === 'duplicate') return 'Merged into another item. Vote there instead.';
  return '';
}

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

export function relativeAge(iso: string): string {
  const elapsed = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(elapsed)) return '';
  if (elapsed < MONTH_MS) return formatTimeAgo(iso);
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function lastMoveLine(status: FeedbackStatus, statusChangedAt: string): string {
  return `Moved to ${STATUS_LABELS[status]} · ${formatDate(statusChangedAt)}`;
}
