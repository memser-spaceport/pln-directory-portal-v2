'use client';

import { ReactNode, useEffect } from 'react';

import { triggerLoader } from '@/utils/common.utils';
import { ContentPanelSkeletonLoader } from '@/components/core/dashboard-pages-layout/ContentPanelSkeletonLoader';

import { useIsMembersListStale } from './hooks/useIsMembersListStale';

import s from './MembersContentLoader.module.scss';

interface Props {
  /** The URL params the server rendered the list for. */
  listSearchParams: Record<string, string>;
  children: ReactNode;
}

/** The toolbar and the list, or the panel skeleton while the server renders a new filter set (as on Teams). */
export function MembersContentLoader(props: Props) {
  const { listSearchParams, children } = props;

  const isStale = useIsMembersListStale(listSearchParams);

  useEffect(() => {
    triggerLoader(isStale);
  }, [isStale]);

  return (
    <>
      {isStale && <ContentPanelSkeletonLoader />}
      {/* Hidden rather than unmounted: the mobile filter sheet lives inside and must stay open while the list loads. */}
      <div className={s.content} hidden={isStale}>
        {children}
      </div>
    </>
  );
}
