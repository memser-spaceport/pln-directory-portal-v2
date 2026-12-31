'use client';

import { useEffect } from 'react';

import { useContactSupportStore } from '@/services/contact-support/store';
import { IUserInfo } from '@/types/shared.types';
import { onDemand } from '@/utils/onDemand';

const dialog = onDemand(() => import('./ContactSupport').then((m) => m.ContactSupport));

export const preloadContactSupport = dialog.preload;

/**
 * The support dialog, downloaded on its first open (LAB-3835). The open state is in the store, so a press, a link with
 * `?dialog=` or any other door that comes before the download still opens it. It stays mounted after that.
 */
export function ContactSupportOnDemand({ userInfo }: { userInfo?: IUserInfo }) {
  const open = useContactSupportStore((state) => state.open);
  const ready = dialog.useReady(open);

  useEffect(() => {
    // The message editor is a chunk inside the dialog's chunk. Asked for here, it does not wait for the dialog.
    if (open) import('@/components/ui/RichTextEditor/RichTextEditor').catch(() => undefined);
  }, [open]);

  return ready && <dialog.Component userInfo={userInfo} />;
}
