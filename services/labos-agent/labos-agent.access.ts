import type { LabosAgentAccess } from '@/types/labos-agent.types';
import { customFetch } from '@/utils/fetch-wrapper';

import { LABOS_AGENT_ENDPOINTS } from './constants';
import { LabosAgentError } from './labos-agent.errors';

/**
 * `GET /v1/labos-agent/access`: the backend's pilot gate for the signed-in member. A 4xx is a real "no". A network
 * error, a 5xx and an unreadable body are no answer, so they throw: the last answer then stays (LAB-3783).
 *
 * In a file of its own because every page asks it, and the chat service brings the stream parser (LAB-3835).
 */
export async function getLabosAgentAccess(): Promise<LabosAgentAccess> {
  const response = await customFetch(
    `${process.env.DIRECTORY_API_URL}${LABOS_AGENT_ENDPOINTS.access}`,
    { method: 'GET' },
    true,
  );
  if (response && response.status >= 500) {
    throw new LabosAgentError(response.status, 'UNKNOWN', response.statusText || 'The agent failed.');
  }
  if (!response?.ok) return { enabled: false };
  const body = await response.json();
  return { enabled: body?.enabled === true };
}
