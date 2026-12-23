import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { useIsAnotherDialogOpen } from './openDialogs';

/**
 * The announcement this page load belongs to. A person who is due two of them gets one per visit: without this, the two
 * would open together, each would see the other as another dialog, and both would step aside.
 */
let holder: string | null = null;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

function useTurn(titleId: string, wanted: boolean): boolean {
  const mine = useSyncExternalStore(
    subscribe,
    () => holder === titleId,
    () => false,
  );
  useEffect(() => {
    if (!wanted || holder !== null) return;
    holder = titleId;
    listeners.forEach((listener) => listener());
  }, [wanted, titleId]);
  return mine;
}

/**
 * When a one-time announcement is on screen: it may show (`canShow`), no other dialog is open, and no other announcement
 * has had this visit. It steps aside, still unseen, if a dialog opens over it.
 */
export function useAnnouncement({
  titleId,
  uid,
  canShow,
  dismiss,
}: {
  titleId: string;
  uid: string | undefined;
  canShow: boolean;
  dismiss: () => void;
}) {
  const anotherDialogOpen = useIsAnotherDialogOpen(canShow, titleId);
  const wanted = canShow && !anotherDialogOpen;
  const isMyTurn = useTurn(titleId, wanted);
  const isOpen = wanted && isMyTurn;

  // The modal stays mounted after it closes, so its exit can play.
  const [hasOpened, setHasOpened] = useState(false);
  if (isOpen && !hasOpened) setHasOpened(true);

  // The buttons still take clicks during that exit: a double click must not save or navigate twice.
  const seenBy = useRef<string | undefined>(undefined);
  const markSeen = useCallback(() => {
    if (!uid || seenBy.current === uid) return false;
    seenBy.current = uid;
    dismiss();
    return true;
  }, [uid, dismiss]);

  return { isOpen, hasOpened, markSeen };
}
