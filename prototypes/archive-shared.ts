/** Pure archive helpers, safe in client components. File-system code lives in archive.ts. */

export const ARCHIVE_GRACE_DAYS = 30;

/** The date (YYYY-MM-DD) after which the cleanup may delete the entry: last open or archive date + grace. */
export function archiveDeleteAfter(archivedOn: string, lastOpen?: string): string {
  const start = lastOpen && lastOpen.slice(0, 10) > archivedOn ? lastOpen.slice(0, 10) : archivedOn;
  const date = new Date(`${start}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + ARCHIVE_GRACE_DAYS);
  return date.toISOString().slice(0, 10);
}

export function formatArchiveDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
