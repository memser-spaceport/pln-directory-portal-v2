import { PAGE_ROUTES } from '@/utils/constants';

import { JOB_DETAIL_PARAM } from './job-detail-link';
import { JOBS_BOARD_TITLE } from './jobSeoTitles';

/**
 * `/jobs?job=<uid>` has the role's name as its title, for link previews. Closing the role takes `job` out of the
 * address without a navigation, so Next keeps that title, and brings it back when Back returns to this entry. This
 * puts the board's title on the board (LAB-3838).
 */
export function syncBoardTabTitle(): void {
  const { pathname, search } = window.location;
  if (pathname !== PAGE_ROUTES.JOBS || new URLSearchParams(search).has(JOB_DETAIL_PARAM)) return;
  if (document.title !== JOBS_BOARD_TITLE) document.title = JOBS_BOARD_TITLE;
}

/** Keeps the title right each time Next writes one, until the returned function is called. */
export function watchBoardTabTitle(): () => void {
  syncBoardTabTitle();
  const observer = new MutationObserver(syncBoardTabTitle);
  observer.observe(document.head, { childList: true, subtree: true, characterData: true });
  return () => observer.disconnect();
}
