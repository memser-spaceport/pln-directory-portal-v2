import { useSyncExternalStore } from 'react';

import { JOB_DETAIL_PARAM } from '@/services/jobs/job-detail-link';

/** An announcement's own title, which also tells its layer apart from every other dialog. */
export const ANNOUNCEMENT_TITLE_ID = 'candidates-announcement-modal-title';
/** The same for the Job Aspirant's one (LAB-3747). */
export const PROFILE_VISIBILITY_TITLE_ID = 'profile-visibility-modal-title';

/**
 * Every open dialog in the app: native ones, labelled ones, the shared `Modal` (`data-modal`), and the layers that
 * carry no dialog role (`data-dialog-layer`: the shared `Drawer`, `MobileDrawer` and the agent panel).
 */
const DIALOG_SELECTOR =
  'dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"], [data-modal], [data-dialog-layer]';

export function isAnotherDialogOpen(ownTitleId: string = ANNOUNCEMENT_TITLE_ID): boolean {
  return Array.from(document.querySelectorAll(DIALOG_SELECTOR)).some((el) => !el.querySelector(`#${ownTitleId}`));
}

function subscribeToDialogs(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['open', 'role', 'aria-modal'],
  });
  return () => observer.disconnect();
}

const noSubscription = () => () => {};

/** Follows the page's dialogs, and only while `active`: nobody else pays for the observer. */
export function useIsAnotherDialogOpen(active: boolean, ownTitleId: string): boolean {
  return useSyncExternalStore(
    active ? subscribeToDialogs : noSubscription,
    () => active && isAnotherDialogOpen(ownTitleId),
    () => false,
  );
}

/**
 * Address params a page opens its own dialog from once its data loads: a news story, a forum post, an event, a role,
 * support and the other `?dialog=` forms, Submit a job, the agent, a Gantry item, a shared AI answer. The page takes
 * the param off when that dialog closes. Without this, the announcement could show first and then give way.
 */
const DIALOG_PARAMS = [
  'news',
  'post',
  'event',
  JOB_DETAIL_PARAM,
  'dialog',
  'submit',
  'applyTo',
  'interestIn',
  'agent',
  'itemId',
  'showmodal',
  // Settings -> MCP connections: `?request=` and `?connection=` open the permissions drawer (McpConnectionsPage).
  'request',
  'connection',
];

/**
 * Params that open a dialog only with one value. The name alone is used for something else on other pages: `edit=profile`
 * opens a form, not a dialog, and IRL keeps its `topics` filter in the address (the digest page's own `topics` and
 * `postnews` params are taken off the address before its dialog opens, so they need no entry here).
 */
const DIALOG_PARAM_VALUES: Record<string, string> = {
  // The applicants page opens Edit criteria (TeamApplicantsView, EDIT_CRITERIA_PARAM).
  edit: 'criteria',
  // The AI app page opens its Deployment settings (AiAppDetailPage).
  settings: 'deployment',
};

export const addressOpensDialog = (params: { has(name: string): boolean; get(name: string): string | null } | null) =>
  DIALOG_PARAMS.some((name) => params?.has(name)) ||
  Object.entries(DIALOG_PARAM_VALUES).some(([name, value]) => params?.get(name) === value);
