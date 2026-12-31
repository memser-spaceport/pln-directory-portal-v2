'use client';

import { ReactNode } from 'react';

import { useJobsFilterStore } from '@/services/jobs/store';

import { FilterStoreUrlSync } from '@/components/common/filters/FilterStoreUrlSync';

interface Props {
  children: ReactNode;
  /** Shown in the rail's place until the URL is read (the server HTML). */
  fallback?: ReactNode;
}

export function JobsFilterUrlSync({ children, fallback }: Props) {
  return (
    <FilterStoreUrlSync store={useJobsFilterStore} fallback={fallback}>
      {children}
    </FilterStoreUrlSync>
  );
}
