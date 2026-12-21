'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { useOneTimeCallout } from '@/hooks/useOneTimeCallout';
import { useCurrentUserStore } from '@/services/auth/store';
import { CANDIDATES_ANNOUNCEMENT_LINK } from '@/services/jobs/candidate-pool.logic';
import { useCandidatesAnnouncement } from '@/services/jobs/hooks/useCandidatePool';
import { PAGE_ROUTES } from '@/utils/constants';
import { isBareRoute } from '@/utils/isBareRoute';

import { addressOpensDialog, useIsAnotherDialogOpen } from './openDialogs';

/** The key in `Member.uiFlags`. The backend reads the same key. */
export const CANDIDATES_ANNOUNCEMENT_FLAG = 'candidates_announcement';

/** Its own chunk, fetched when it is about to show. If the fetch fails, nothing shows and nothing breaks. */
const CandidatesAnnouncementModal = dynamic(
  () => import('./CandidatesAnnouncementModal').then((m) => m.CandidatesAnnouncementModal).catch(() => () => null),
  { ssr: false },
);

/**
 * Shows the Candidates launch modal once to a member in the launch audience (LAB-3729). Mounted for the whole app in
 * the root layout.
 *
 * The audience is the backend's answer, asked for only while the member's record says they have not seen it. The modal
 * waits until no other dialog is open, and steps aside, still unseen, if one opens over it. Closing it in any way
 * counts as seen, and so does opening the Candidates page.
 */
export function CandidatesAnnouncement() {
  const pathname = usePathname() ?? '';
  const searchParams = useSearchParams();
  const router = useRouter();
  const uid = useCurrentUserStore((state) => state.currentUser?.uid);
  const { open: unseen, dismiss } = useOneTimeCallout(CANDIDATES_ANNOUNCEMENT_FLAG);
  const { data } = useCandidatesAnnouncement(uid, unseen && !isBareRoute(pathname));

  const due = Boolean(uid) && unseen && data?.show === true;
  const onCandidatesPage = pathname === PAGE_ROUTES.JOB_CANDIDATES;
  const canShow = due && !onCandidatesPage && !isBareRoute(pathname) && !addressOpensDialog(searchParams);
  const anotherDialogOpen = useIsAnotherDialogOpen(canShow);
  const isOpen = canShow && !anotherDialogOpen;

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

  useEffect(() => {
    if (due && onCandidatesPage) markSeen();
  }, [due, onCandidatesPage, markSeen]);

  if (!hasOpened) return null;

  return (
    <CandidatesAnnouncementModal
      isOpen={isOpen}
      onClose={markSeen}
      onBrowse={() => {
        if (markSeen()) router.push(CANDIDATES_ANNOUNCEMENT_LINK);
      }}
    />
  );
}
