'use client';

import { clsx } from 'clsx';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { triggerLoader } from '@/utils/common.utils';
import { useFilterStore } from '@/services/members/store';
import { useMembersListRequest } from '@/services/members/useMembersListRequest';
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
 * The toolbar and the list. From a filter change until its list arrives, the old results stay and dim; the panel
 * skeleton replaces them only when the server takes longer than `MEMBERS_SKELETON_DELAY_MS` after the URL write.
 */
export function MembersContentLoader(props: Props) {
  const { listSearchParams, children } = props;

  const isStale = useIsMembersListStale(listSearchParams);
  const storeKey = useFilterStore((state) => toTrackedParamsKey(state.params));
  const requestedKey = useMembersListRequest((state) => state.requestedKey);
  // The server is rendering the filters on screen: the URL sync has written them.
  const isRequested = isStale && requestedKey === storeKey;
  const [isSlow, setIsSlow] = useState(false);
  const [hasShownSkeleton, setHasShownSkeleton] = useState(false);

  // Each wait starts over: the list has arrived, so the next filter change dims first again.
  if (!isStale && isSlow) {
    setIsSlow(false);
  }

  useEffect(() => {
    triggerLoader(isStale);
  }, [isStale]);

  // Timed from the URL write of the filters on screen. A newer change waits for its own write; once shown, the skeleton
  // stays until a list matches.
  useEffect(() => {
    if (!isRequested) return;
    const timer = setTimeout(() => {
      setIsSlow(true);
      setHasShownSkeleton(true);
    }, MEMBERS_SKELETON_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isRequested]);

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
