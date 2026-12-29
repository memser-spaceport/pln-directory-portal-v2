/**
 * Prototype archive. Server-only: the registry and this file are read by the
 * /prototypes server pages, never by a client component.
 *
 * - An entry with `archivedOn` leaves the main index for the Archived section.
 * - Opening it on the dev server writes the time to `archive-opens.json`; each
 *   open restarts the clock.
 * - `node prototypes/scripts/archive-cleanup.mjs` lists entries that went
 *   ARCHIVE_GRACE_DAYS without an open; `--apply` deletes them.
 *
 * Opens on the Vercel share link are not recorded (read-only file system).
 * To keep a prototype for good, remove its `archivedOn` line in registry.ts.
 */
import { readFileSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export { ARCHIVE_GRACE_DAYS, archiveDeleteAfter } from './archive-shared';

const OPENS_FILE = path.join(process.cwd(), 'prototypes', 'archive-opens.json');

type OpensLog = Record<string, string>;

/** Last open per archived key (ISO timestamps). Read with fs so the file is not in the module graph. */
export function readArchiveOpens(): OpensLog {
  try {
    return JSON.parse(readFileSync(OPENS_FILE, 'utf8')) as OpensLog;
  } catch {
    return {};
  }
}

/** Records an open of an archived prototype. Dev server only; never throws. */
export async function recordArchiveOpen(key: string): Promise<void> {
  if (process.env.NODE_ENV !== 'development') return;
  try {
    let log: OpensLog = {};
    try {
      log = JSON.parse(await readFile(OPENS_FILE, 'utf8')) as OpensLog;
    } catch {
      // first open: no file yet
    }
    log[key] = new Date().toISOString();
    const sorted = Object.fromEntries(Object.entries(log).sort(([a], [b]) => a.localeCompare(b)));
    await mkdir(path.dirname(OPENS_FILE), { recursive: true });
    await writeFile(OPENS_FILE, `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');
  } catch (error) {
    console.warn('[prototypes] could not record archive open', error);
  }
}
