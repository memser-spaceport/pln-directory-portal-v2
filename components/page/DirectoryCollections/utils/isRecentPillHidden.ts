/** Hidden while its count is unknown too (loading or failed), so the pill never flashes in and out. */
export function isRecentPillHidden(preview: { total: number } | undefined, minTotal: number): boolean {
  return !preview || preview.total < minTotal;
}
