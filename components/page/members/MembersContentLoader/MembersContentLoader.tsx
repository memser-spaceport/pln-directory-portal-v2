'use client';

import { clsx } from 'clsx';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { triggerLoader } from '@/utils/common.utils';
import { ContentPanelSkeletonLoader } from '@/components/core/dashboard-pages-layout/ContentPanelSkeletonLoader';

import { useIsMembersListStale } from './hooks/useIsMembersListStale';

import s from './MembersContentLoader.module.scss';

/** How long the list may load with the old results dimmed before the panel skeleton takes its place (LAB-3650). */
export const MEMBERS_SKELETON_DELAY_MS = 400;

interface ListLoadState {
  /** The results on screen are for the previous filters; the new ones are on their way. */
  isDimmed: boolean;
  /** The skeleton has replaced the list at least once: the results fade in each time it goes away. */
  fadesInAfterSkeleton: boolean;
}

const MembersListLoadContext = createContext<ListLoadState>({ isDimmed: false, fadesInAfterSkeleton: false });

interface Props {
  /** The URL params the server rendered the list for. */
  listSearchParams: Record<string, string>;
  children: ReactNode;
}

/**
 * The toolbar and the list. While the server renders a new filter set, the old results stay and dim; the panel
 * skeleton replaces them only when that takes longer than `MEMBERS_SKELETON_DELAY_MS`.
 */
export function MembersContentLoader(props: Props) {
  const { listSearchParams, children } = props;

  const isStale = useIsMembersListStale(listSearchParams);
  const [isSlow, setIsSlow] = useState(false);
  const [hasShownSkeleton, setHasShownSkeleton] = useState(false);

  // Each wait starts over: the list has arrived, so the next filter change dims first again.
  if (!isStale && isSlow) {
    setIsSlow(false);
  }

  useEffect(() => {
    triggerLoader(isStale);
  }, [isStale]);

  // Timed from the first change: more changes while the list loads (typing a search) do not restart it.
  useEffect(() => {
    if (!isStale) return;
    const timer = setTimeout(() => {
      setIsSlow(true);
      setHasShownSkeleton(true);
    }, MEMBERS_SKELETON_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isStale]);

  const showSkeleton = isStale && isSlow;

  return (
    <MembersListLoadContext.Provider
      value={{ isDimmed: isStale && !showSkeleton, fadesInAfterSkeleton: hasShownSkeleton }}
    >
      {showSkeleton && <ContentPanelSkeletonLoader />}
      {/* Hidden rather than unmounted: the mobile filter sheet lives inside and must stay open while the list loads. */}
      <div className={s.content} hidden={showSkeleton}>
        {children}
      </div>
    </MembersListLoadContext.Provider>
  );
}

/**
 * The part of the list that dims while new results load: the cards and the empty state, not the search, the pills
 * or the mobile filter bar, which stay usable (and typing stays instant).
 */
export function MembersListResults({ children }: { children: ReactNode }) {
  const { isDimmed, fadesInAfterSkeleton } = useContext(MembersListLoadContext);

  return (
    <div
      className={clsx(s.results, isDimmed && s.dimmed, fadesInAfterSkeleton && s.fadeInOnShow)}
      data-loading={isDimmed ? 'dimmed' : undefined}
      aria-busy={isDimmed || undefined}
    >
      {children}
    </div>
  );
}
