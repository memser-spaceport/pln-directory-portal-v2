import type { LabosAgentOpenContext } from '@/types/labos-agent.types';
import { PAGE_ROUTES } from '@/utils/constants';

import { pageContextFromLocation } from './labos-agent.page-context';
import { useLabosAgentStore } from './store';

/**
 * The page the member is on now, for the corner, Ctrl/⌘ J, the launch bar and the chip that follows the page. The open
 * candidate (LAB-3783) comes from the page itself (`pageCandidate`): the URL has no name, and it cannot say whether
 * the agent may read this person. The path check drops a candidate whose page is on its way out.
 */
export function currentPageContext(uid?: string | null): LabosAgentOpenContext | null {
  const { pathname, search } = window.location;
  const { pageCandidate } = useLabosAgentStore.getState();
  if (pageCandidate && pathname.replace(/\/+$/, '') === PAGE_ROUTES.JOB_CANDIDATES) return pageCandidate;
  return pageContextFromLocation(pathname, search, uid);
}
