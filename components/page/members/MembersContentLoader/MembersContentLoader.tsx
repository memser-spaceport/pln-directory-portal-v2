'use client';

import { clsx } from 'clsx';
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';

import { triggerLoader } from '@/utils/common.utils';
import { useFilterStore } from '@/services/members/store';
import { useMembersListRequest } from '@/services/members/useMembersListRequest';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { ContentPanelSkeletonLoader } from '@/components/core/dashboard-pages-layout/ContentPanelSkeletonLoader';

import { useIsMembersListStale } from './hooks/useIsMembersListStale';
import { toTrackedParamsKey } from './utils/toTrackedParamsKey';

import s from './MembersContentLoader.module.scss';

/**
 * How long the server may take to render the requested list, with the old results dimmed, before the panel skeleton
 * takes their place (LAB-3650). Counted from the URL write, which comes 700 ms after a filter change (the URL sync's
 * debounce), not from the change itself.
 */
export const MEMBERS_SKELETON_DELAY_MS = 400;

interface ListLoadState {
  /** The results on screen are for the previous filters; the new ones are on their way. */
  isDimmed: boolean;
  /** The server is slow: the skeleton stands in for the results. */
  showSkeleton: boolean;
}

const MembersListLoadContext = createContext<ListLoadState>({
  isDimmed: false,
  showSkeleton: false,
});

interface Props {
  /** The URL params the server rendered the list for. */
  listSearchParams: Record<string, string>;
  children: ReactNode;
}

/**
 * The loading state of the members list, for `MembersListResults` below it. From a filter change until its list
 * arrives, the old results stay and dim; the skeleton replaces them only when the server takes longer than
 * `MEMBERS_SKELETON_DELAY_MS` after the URL write. The toolbar, search, pills and mobile filter bar never hide, so
 * focus and typing survive a slow load.
 */
export function MembersContentLoader(props: Props) {
  const { listSearchParams, children } = props;

  const isStale = useIsMembersListStale(listSearchParams);
  const storeKey = useFilterStore((state) => toTrackedParamsKey(state.params));
  const requestedKey = useMembersListRequest((state) => state.requestedKey);
  const setRequestedKey = useMembersListRequest((state) => state.setRequestedKey);
  // The server is rendering the filters on screen: the URL sync has written them.
  const isRequested = isStale && requestedKey === storeKey;
  const [isSlow, setIsSlow] = useState(false);

  // Each wait starts over: the list has arrived, so the next filter change dims first again.
  if (!isStale && isSlow) {
    setIsSlow(false);
  }

  useEffect(() => {
    triggerLoader(isStale);
  }, [isStale]);

  // Forget a request once its list has arrived, and on the first hydrated run when the list already matches (an old key
  // from a remount or demo-day): kept, a later pick of the same filters would count as written at the click. A match
  // with the filters on screen is not enough: a push for other filters, or the hydration's own write, is still on its way.
  const isHydrated = useMembersFilterHydration((state) => state.isHydrated);
  const listKey = toTrackedParamsKey(new URLSearchParams(listSearchParams));
  const checkedOnMount = useRef(false);
  useEffect(() => {
    if (!isHydrated) return;
    const isFirstCheck = !checkedOnMount.current;
    checkedOnMount.current = true;
    if (requestedKey !== null && (requestedKey === listKey || (isFirstCheck && !isStale))) {
      setRequestedKey(null);
    }
  }, [isHydrated, isStale, requestedKey, listKey, setRequestedKey]);

  // Timed from the URL write of the filters on screen. A newer change waits for its own write; once shown, the skeleton
  // stays until a list matches.
  useEffect(() => {
    if (!isRequested) return;
    const timer = setTimeout(() => setIsSlow(true), MEMBERS_SKELETON_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isRequested]);

  const showSkeleton = isStale && isSlow;

  return (
    <MembersListLoadContext.Provider value={{ isDimmed: isStale, showSkeleton }}>
      {children}
    </MembersListLoadContext.Provider>
  );
}

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/**
 * The part of the list that dims while new results load, and that the skeleton replaces when they are slow: the cards
 * and the empty state. Not the search, the pills or the mobile filter bar, which stay usable (typing stays instant).
 * `skeleton` is what stands in for them (the members card grid passes tiles in its own grid); the panel skeleton by
 * default.
 */
export function MembersListResults({ children, skeleton }: { children: ReactNode; skeleton?: ReactNode }) {
  const { isDimmed, showSkeleton } = useContext(MembersListLoadContext);
  // The skeleton fades in on top of the dimmed results, and they hide only once it covers them, so no frame is empty.
  // If the list lands first, the skeleton goes and the new results show straight away. When the list lands after it
  // has covered them, the skeleton fades out on top of the new results. Reduced motion: no fades, so it cuts both ways.
  const [isCovered, setIsCovered] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  if (!showSkeleton && isCovered) {
    setIsCovered(false);
    setIsLeaving(!prefersReducedMotion());
  }
  if (showSkeleton && isLeaving) {
    setIsLeaving(false);
  }
  const isHidden = showSkeleton && (isCovered || prefersReducedMotion());
  const isDimmedOnScreen = isDimmed && !isHidden;
  // A fade ends, or is cancelled (reduced motion turned on mid-fade sets `animation: none`): either way it is done.
  // Not the shimmer of the tiles inside, whose events bubble.
  const onSkeletonFadeDone = (event: Pick<Event, 'target' | 'currentTarget'>) => {
    if (event.target !== event.currentTarget) return;
    if (isLeaving) setIsLeaving(false);
    else setIsCovered(true);
  };
  // React has no `onAnimationCancel`, so the cancel is a native listener.
  const skeletonBoxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = skeletonBoxRef.current;
    if (!box) return;
    box.addEventListener('animationcancel', onSkeletonFadeDone);
    return () => box.removeEventListener('animationcancel', onSkeletonFadeDone);
  });

  return (
    <div className={s.root}>
      {/* Hidden, not unmounted, behind the skeleton: the cards keep their state. */}
      <div
        className={clsx(s.results, isDimmedOnScreen && s.dimmed)}
        hidden={isHidden}
        data-loading={isDimmedOnScreen ? 'dimmed' : undefined}
        aria-busy={isDimmedOnScreen || undefined}
      >
        {children}
      </div>
      {(showSkeleton || isLeaving) && (
        <div
          className={clsx(s.skeleton, !isHidden && s.covering, isLeaving && s.leaving)}
          aria-busy={showSkeleton || undefined}
          aria-hidden={isLeaving || undefined}
          ref={skeletonBoxRef}
          onAnimationEnd={onSkeletonFadeDone}
        >
          {skeleton ?? <ContentPanelSkeletonLoader withHeader={false} />}
        </div>
      )}
    </div>
  );
}
