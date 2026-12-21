import { useSyncExternalStore } from 'react';

import { JOB_DETAIL_PARAM } from '@/services/jobs/job-detail-link';

/** The announcement's own title, which also tells its layer apart from every other dialog. */
export const ANNOUNCEMENT_TITLE_ID = 'candidates-announcement-modal-title';

/**
 * Every open dialog in the app: native ones, labelled ones, the shared `Modal` (`data-modal`), and the layers that
 * carry no dialog role (`data-dialog-layer`: the shared `Drawer`, `MobileDrawer` and the agent panel).
 */
const DIALOG_SELECTOR =
  'dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"], [data-modal], [data-dialog-layer]';

export function isAnotherDialogOpen(): boolean {
  return Array.from(document.querySelectorAll(DIALOG_SELECTOR)).some(
    (el) => !el.querySelector(`#${ANNOUNCEMENT_TITLE_ID}`),
  );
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
export function useIsAnotherDialogOpen(active: boolean): boolean {
  return useSyncExternalStore(
    active ? subscribeToDialogs : noSubscription,
    () => active && isAnotherDialogOpen(),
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
];

export const addressOpensDialog = (params: { has(name: string): boolean } | null) =>
  DIALOG_PARAMS.some((name) => params?.has(name));
