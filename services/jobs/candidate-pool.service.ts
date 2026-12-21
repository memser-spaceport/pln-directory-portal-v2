import {
  CandidatePoolAccessResponse,
  CandidatePoolAccessResponseSchema,
  CandidatePoolReachOutResponse,
  CandidatePoolReachOutResponseSchema,
  CandidatePoolResponse,
  CandidatePoolResponseSchema,
  CandidatesAnnouncementResponse,
  CandidatesAnnouncementResponseSchema,
} from '@/schema/candidate-pool';
import { customFetch } from '@/utils/fetch-wrapper';
import { getCookiesFromClient } from '@/utils/third-party.helper';

const CANDIDATE_POOL_API_URL = `${process.env.DIRECTORY_API_URL}/v1/candidate-pool`;

export class CandidatePoolHttpError extends Error {
  constructor(readonly status: number) {
    super(`Candidate pool request failed (${status})`);
  }
}

async function readJson(response: Response | undefined): Promise<unknown> {
  if (!response) throw new CandidatePoolHttpError(0);
  if (!response.ok) throw new CandidatePoolHttpError(response.status);
  return response.json();
}

export async function fetchCandidatePoolAccess(signal?: AbortSignal): Promise<CandidatePoolAccessResponse> {
  const response = await customFetch(CANDIDATE_POOL_API_URL + '/access', { method: 'GET', signal }, true);
  return CandidatePoolAccessResponseSchema.parse(await readJson(response));
}

/** A later answer would open the modal over whatever the member is doing by then. */
const ANNOUNCEMENT_TIMEOUT_MS = 5_000;

/**
 * Whether to show the Candidates launch modal (LAB-3729). It runs by itself on every page, so it must never end the
 * session: `customFetch` gets the token by hand and `false`, because its token mode signs the member out and reloads
 * the page when a 401 repeats. Any failure rejects, and the caller then shows nothing.
 */
export async function fetchCandidatesAnnouncement(): Promise<CandidatesAnnouncementResponse> {
  const { authToken } = getCookiesFromClient();
  if (!authToken) throw new CandidatePoolHttpError(401);
  const response = await customFetch(
    CANDIDATE_POOL_API_URL + '/announcement',
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${authToken}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(ANNOUNCEMENT_TIMEOUT_MS),
    },
    false,
  );
  return CandidatesAnnouncementResponseSchema.parse(await readJson(response));
}

export async function fetchCandidatePool(signal?: AbortSignal): Promise<CandidatePoolResponse> {
  const response = await customFetch(CANDIDATE_POOL_API_URL, { method: 'GET', signal }, true);
  return CandidatePoolResponseSchema.parse(await readJson(response));
}

export async function reachOutToCandidate(memberUid: string, message: string): Promise<CandidatePoolReachOutResponse> {
  const response = await customFetch(
    `${CANDIDATE_POOL_API_URL}/${encodeURIComponent(memberUid)}/reach-out`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    },
    true,
  );
  return CandidatePoolReachOutResponseSchema.parse(await readJson(response));
}
