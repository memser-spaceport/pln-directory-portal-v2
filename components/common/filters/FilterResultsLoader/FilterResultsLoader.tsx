'use client';

import { clsx } from 'clsx';
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';

import { ContentPanelSkeletonLoader } from '@/components/core/dashboard-pages-layout/ContentPanelSkeletonLoader';

import s from './FilterResultsLoader.module.scss';

/**
 * How long the new results may take, with the old ones dimmed, before the skeleton takes their place (LAB-3650). Counted
 * from the request for the new results (each page says when that is), not from the filter change. Shared by Members,
 * Teams and Projects (LAB-3653), so a change here applies to all three.
 */
export const FILTER_RESULTS_SKELETON_DELAY_MS = 400;

interface ResultsLoadState {
  /** The results on screen are for the previous filters; the new ones are on their way. */
  isDimmed: boolean;
  /** The new results are slow: the skeleton stands in for them. */
  showSkeleton: boolean;
}

const ResultsLoadContext = createContext<ResultsLoadState>({
  isDimmed: false,
  showSkeleton: false,
});

interface ProviderProps {
  /** The results on screen are for other filters than the ones the viewer chose. */
  isStale: boolean;
  /**
   * Which request for the new results is on its way, or `null` while none is (the page has not asked yet). The skeleton
   * wait starts when this turns non-null and starts over when it changes to a newer request.
   */
  requestKey: string | null;
  children: ReactNode;
}

/**
 * The loading state of a filtered list, for the `FilterResults` below it (LAB-3650, shared in LAB-3653). From a filter
 * change until its results arrive, the old results stay and dim; the skeleton replaces them only when the results take
 * longer than `FILTER_RESULTS_SKELETON_DELAY_MS` after the page's request. Once shown, the skeleton stays until the
 * results match. Each page says what "stale" and "requested" mean for it.
 */
export function FilterResultsLoadProvider({ isStale, requestKey, children }: ProviderProps) {
  const [isSlow, setIsSlow] = useState(false);

  // Each wait starts over: the list has arrived, so the next filter change dims first again.
  if (!isStale && isSlow) {
    setIsSlow(false);
  }

  // Timed from the request for the filters on screen. A newer change waits for its own request; once shown, the
  // skeleton stays until a list matches.
  useEffect(() => {
    if (requestKey === null) return;
    const timer = setTimeout(() => setIsSlow(true), FILTER_RESULTS_SKELETON_DELAY_MS);
    return () => clearTimeout(timer);
  }, [requestKey]);

  const showSkeleton = isStale && isSlow;

  return (
    <ResultsLoadContext.Provider value={{ isDimmed: isStale, showSkeleton }}>{children}</ResultsLoadContext.Provider>
  );
}

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

interface ResultsProps {
  children: ReactNode;
  /** What stands in for the results when they are slow, laid out like them (tiles in the page's grid); the panel
   * skeleton by default. */
  skeleton?: ReactNode;
}

/**
 * The part of a filtered list that dims while new results load, and that the skeleton replaces when they are slow: the
 * cards and the empty state. Not the toolbar, the search, the pills or the mobile filter bar, which stay usable (typing
 * stays instant).
 */
export function FilterResults({ children, skeleton }: ResultsProps) {
  const { isDimmed, showSkeleton } = useContext(ResultsLoadContext);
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
