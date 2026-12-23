'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useSearchParams } from 'next/navigation';

import { useJobsAnalytics, type JobSurface } from '@/analytics/jobs.analytics';
import type { ListedCandidate } from '@/components/page/jobs/hooks/useJobBoardViewer';
import { useOneTimeCallout } from '@/hooks/useOneTimeCallout';
import { useHasStoredCv } from '@/services/members/hooks/useHasStoredCv';
import type { BoardViewerState } from '@/services/jobs/job-board-viewer';
import { PAGE_ROUTES } from '@/utils/constants';

import { PROFILE_VISIBILITY_TITLE_ID, addressOpensDialog } from './openDialogs';
import { useAnnouncement } from './useAnnouncement';

/** The key in `Member.uiFlags`. */
export const PROFILE_VISIBILITY_FLAG = 'profile_visibility_announcement';

// The apply controller can remount on client navigation without a new page load.
const recordedImpressions = new Set<string>();

/** Its own chunk, fetched when it is about to show. If the fetch fails, nothing shows and nothing breaks. */
const ProfileVisibilityModal = dynamic(
  () => import('./ProfileVisibilityModal').then((m) => m.ProfileVisibilityModal).catch(() => () => null),
  { ssr: false },
);

/**
 * Tells a Job Aspirant once how teams find their profile (LAB-3747): when the apply flow closes after they signed up,
 * otherwise on their first visit to the board. Only for people the Candidates page lists, because it says so.
 */
export function ProfileVisibilityAnnouncement({
  memberUid,
  candidate,
  viewerState,
  source,
  justSignedUp,
  flowIsOpen,
  onOpenProfile,
}: {
  memberUid: string;
  candidate: ListedCandidate;
  viewerState: BoardViewerState;
  source: JobSurface;
  /** The account was made on this page load: the modal shows on whichever page the apply flow was. */
  justSignedUp: boolean;
  /** The apply flow is open or on its way: its drawer is a separate chunk, so the page may not hold it yet. */
  flowIsOpen: boolean;
  onOpenProfile: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { open: unseen, dismiss } = useOneTimeCallout(PROFILE_VISIBILITY_FLAG);
  const hasCv = useHasStoredCv(memberUid);
  const { onJobProfileVisibilityModalViewed, onJobProfileVisibilityModalDismissed } = useJobsAnalytics();

  /* A link that opens the flow (`applyTo`, `job`) holds the modal back until the flow is there, and not after it: the
     board takes the param off behind Next's back, so Next still reports it, and later writes it back to the address. */
  const [flowHasOpened, setFlowHasOpened] = useState(false);
  if (flowIsOpen && !flowHasOpened) setFlowHasOpened(true);

  const { isOpen, hasOpened, markSeen } = useAnnouncement({
    titleId: PROFILE_VISIBILITY_TITLE_ID,
    uid: memberUid,
    canShow:
      unseen &&
      hasCv !== undefined &&
      !flowIsOpen &&
      (justSignedUp || pathname === PAGE_ROUTES.JOBS) &&
      (flowHasOpened || !addressOpensDialog(searchParams)),
    dismiss,
  });

  if (!hasOpened) return null;

  const event = {
    viewer_state: viewerState,
    source,
    entry: justSignedUp ? ('after-sign-up' as const) : ('board-visit' as const),
    has_cv: hasCv ?? null,
  };

  return (
    <ProfileVisibilityModal
      isOpen={isOpen}
      candidate={candidate}
      hasCv={hasCv ?? null}
      onShow={() => {
        if (recordedImpressions.has(memberUid)) return;
        recordedImpressions.add(memberUid);
        onJobProfileVisibilityModalViewed(event);
      }}
      onClose={(dismiss_method) => {
        if (markSeen() && recordedImpressions.has(memberUid)) {
          onJobProfileVisibilityModalDismissed({ ...event, dismiss_method });
        }
      }}
      onOpenProfile={() => {
        if (markSeen()) onOpenProfile();
      }}
    />
  );
}
