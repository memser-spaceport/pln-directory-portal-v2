'use client';

import { useEffect } from 'react';

import { toast } from '@/components/core/ToastContainer';
import { useContactSupportStore } from '@/services/contact-support/store';
import { IUserInfo } from '@/types/shared.types';
import { DID_NOT_LOAD_MESSAGE, onDemand } from '@/utils/onDemand';

const dialog = onDemand(() => import('./ContactSupport').then((m) => m.ContactSupport));

export const preloadContactSupport = dialog.preload;

/** For every button that opens the support dialog: starts the download early, and says while a press waits for it. */
export function useContactSupportButton() {
  const open = useContactSupportStore((state) => state.open);
  const loaded = dialog.useLoaded();

  return {
    onPointerEnter: preloadContactSupport,
    onFocus: preloadContactSupport,
    onTouchStart: preloadContactSupport,
    ...(open && !loaded && { 'aria-busy': true }),
  };
}

function giveUp() {
  const { metadata, actions } = useContactSupportStore.getState();
  // What a close of the dialog does. After "access denied" it signs the person out.
  actions.closeModal();
  if (typeof metadata?.onCancel === 'function') metadata.onCancel();
  toast.error(DID_NOT_LOAD_MESSAGE);
}

/**
 * The support dialog, downloaded on its first open (LAB-3835). The open state is in the store, so a press, a link with
 * `?dialog=` or any other door that comes before the download still opens it. It stays mounted after that.
 */
export function ContactSupportOnDemand({ userInfo }: { userInfo?: IUserInfo }) {
  const open = useContactSupportStore((state) => state.open);
  const ready = dialog.useReady(open, giveUp);

  useEffect(() => {
    // The message editor is a chunk inside the dialog's chunk. Asked for here, it does not wait for the dialog.
    if (open) import('@/components/ui/RichTextEditor/RichTextEditor').catch(() => undefined);
  }, [open]);

  return ready && <dialog.Component userInfo={userInfo} />;
}
