import { RECENT_PILL_MIN_TOTAL } from '../constants';

/** Hidden while its count is unknown too (loading or failed), so the pill never flashes in and out. */
export function isRecentPillHidden(preview: { total: number } | undefined): boolean {
  return !preview || preview.total < RECENT_PILL_MIN_TOTAL;
}
