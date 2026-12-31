import { getMemberInfo } from '@/services/members.service';
import { withAllLists } from '@/services/job-alerts/with-all-lists';
import type { IJobAlert, IJobAlertsListResponse } from '@/types/job-alerts.types';
import type { IUserInfo } from '@/types/shared.types';
import { getHeader } from '@/utils/common.utils';
import { filterStateToURLSearchParams } from '@/utils/job-alerts.utils';

import { boardViewerDetails, type BoardViewerDetails } from './board-viewer-details';
import { SHOW_JOB_BOARD_APPLY } from './constants';

/**
 * What the server render of `/jobs` reads for the signed-in member, so that the first HTML has their job alert and
 * their banner and the list does not move when the browser learns them (LAB-3835). Every read carries the member's own
 * token and `no-store`: nothing here may reach another member. A read that fails or is slow gives `undefined`, and the
 * browser finds out by itself, as before.
 */

/** The page waits this long for these reads together. They run beside the list, which is the slower one. */
const TIMEOUT_MS = 1_500;

export const memberReadsDeadline = () => AbortSignal.timeout(TIMEOUT_MS);

const read = (path: string, authToken: string, signal: AbortSignal) =>
  fetch(`${process.env.DIRECTORY_API_URL}/v1/${path}`, {
    method: 'GET',
    headers: getHeader(authToken),
    cache: 'no-store',
    signal,
  });

const orUndefined = async <T>(
  signal: AbortSignal,
  work: (signal: AbortSignal) => Promise<T | undefined>,
): Promise<T | undefined> => {
  if (signal.aborted) return undefined;
  const late = new Promise<undefined>((resolve) => signal.addEventListener('abort', () => resolve(undefined)));
  return Promise.race([work(signal).catch(() => undefined), late]);
};

export const readServerJobAlerts = (authToken: string, deadline: AbortSignal) =>
  orUndefined<IJobAlertsListResponse>(deadline, async (signal) => {
    const response = await read('job-alerts', authToken, signal);
    return response.ok ? withAllLists(await response.json()) : undefined;
  });

export interface ServerBoardViewer extends BoardViewerDetails {
  /** Asked only for a member the Candidates page lists: their banner's button names the CV. */
  hasCv: boolean;
}

export const readServerBoardViewer = (userInfo: IUserInfo | undefined, authToken: string, deadline: AbortSignal) =>
  orUndefined<ServerBoardViewer>(deadline, async (signal) => {
    const uid = userInfo?.uid;
    if (!SHOW_JOB_BOARD_APPLY || !uid) return undefined;
    const record = await getMemberInfo(uid, authToken);
    if (record.isError) return undefined;

    const details = (experienceCount: number | undefined) =>
      boardViewerDetails({
        isLoggedIn: true,
        userInfo,
        member: 'data' in record ? record.data : null,
        isResolved: true,
        experienceCount,
      });
    const { jobAspirant, candidate } = details(undefined);
    if (!jobAspirant) return { ...details(undefined), hasCv: false };

    const [experiences, cv] = await Promise.all([
      read(`members/${uid}/experiences`, authToken, signal),
      candidate ? read(`members/${uid}/cv-imports/latest`, authToken, signal) : null,
    ]);
    if (!experiences.ok || (cv && !cv.ok && cv.status !== 404 && cv.status !== 403)) return undefined;
    const rows = await experiences.json();
    return {
      ...details(Array.isArray(rows) ? rows.length : 0),
      hasCv: Boolean(cv?.ok && (await cv.json()).file),
    };
  });

/** Params that say where a visitor came from. With any other param the browser decides, as before. */
const isSourceParam = (name: string) => name.startsWith('utm_') || name === 'ref';

/** Whether a page load of this address may go on to the member's job alert. */
export const mayLandOnAlert = (params: URLSearchParams) => [...params.keys()].every(isSourceParam);

/**
 * Where a page load of `/jobs` goes for a member with a saved job alert: the board with the alert's filters, which the
 * browser would otherwise open only after it had shown the whole board. For an address that `mayLandOnAlert`.
 */
export function alertLandingPath(params: URLSearchParams, alert: IJobAlert | undefined): string | null {
  if (!alert) return null;
  const target = filterStateToURLSearchParams(alert.filterState);
  if (target.size === 0) return null;
  for (const [name, value] of params) target.append(name, value);
  return `/jobs?${target}`;
}
