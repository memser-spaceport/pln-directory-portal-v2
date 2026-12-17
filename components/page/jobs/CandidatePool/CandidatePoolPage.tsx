'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';

import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import DashboardPagesLayout from '@/components/core/dashboard-pages-layout/DashboardPagesLayout';
import { FilterStoreUrlSync } from '@/components/common/filters/FilterStoreUrlSync/FilterStoreUrlSync';
import { useLoginRedirect } from '@/components/core/login/utils/loginRedirect';
import { filterPool, readPoolQuery } from '@/services/jobs/candidate-pool.logic';
import { CandidatePoolHttpError } from '@/services/jobs/candidate-pool.service';
import { useCandidatePoolFilterStore } from '@/services/jobs/candidatePoolStore';
import { useCandidatePool, useCandidatePoolAccess } from '@/services/jobs/hooks/useCandidatePool';
import type { CandidatePoolResponse } from '@/schema/candidate-pool';
import { PAGE_ROUTES } from '@/utils/constants';
import { getCookiesFromClient } from '@/utils/third-party.helper';

import { CandidatePoolContent } from './CandidatePoolContent';
import { CandidatePoolFilters } from './CandidatePoolFilters';
import { CandidateProfileView } from './CandidateProfileView';

export function CandidatePoolPage() {
  const router = useRouter();
  const loginRedirect = useLoginRedirect();
  const { authToken } = getCookiesFromClient();
  const access = useCandidatePoolAccess();
  const canAccess = Boolean(access.data?.canAccess);
  const pool = useCandidatePool(canAccess);

  useEffect(() => {
    if (!authToken) {
      loginRedirect({ replace: true });
      return;
    }
    if (access.isError || (access.isSuccess && !access.data.canAccess)) {
      router.replace(PAGE_ROUTES.JOBS);
    }
  }, [authToken, access.isError, access.isSuccess, access.data, loginRedirect, router]);

  useEffect(() => {
    if (pool.error instanceof CandidatePoolHttpError && (pool.error.status === 401 || pool.error.status === 403)) {
      router.replace(PAGE_ROUTES.JOBS);
    }
  }, [pool.error, router]);

  if (!authToken || !canAccess || !pool.data) return null;

  return (
    <FilterStoreUrlSync store={useCandidatePoolFilterStore} strategy="history" debounceTime={300}>
      <PoolBody data={pool.data} />
    </FilterStoreUrlSync>
  );
}

function PoolBody({ data }: { data: CandidatePoolResponse }) {
  const params = useCandidatePoolFilterStore((state) => state.params);
  const setParam = useCandidatePoolFilterStore((state) => state.setParam);
  const query = readPoolQuery(params);
  const shown = useMemo(() => filterPool(data.candidates, query), [data.candidates, query]);
  const openUid = params.get('open');
  const open = shown.find((candidate) => candidate.uid === openUid) ?? null;
  const analytics = useJobsAnalytics();
  const viewed = useRef(false);

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    analytics.onJobCandidatesPoolViewed({ candidate_count: data.candidates.length });
  }, [analytics, data.candidates.length]);

  const onOpen = (uid: string) => {
    setParam('open', uid);
    window.scrollTo(0, 0);
  };

  if (open) {
    return <CandidateProfileView shown={shown} candidate={open} onOpen={onOpen} onBack={() => setParam('open', undefined)} />;
  }

  return (
    <DashboardPagesLayout
      filters={<CandidatePoolFilters candidates={data.candidates} leadTeams={data.leadTeams} />}
      content={<CandidatePoolContent candidates={data.candidates} leadTeams={data.leadTeams} onOpen={onOpen} />}
    />
  );
}
