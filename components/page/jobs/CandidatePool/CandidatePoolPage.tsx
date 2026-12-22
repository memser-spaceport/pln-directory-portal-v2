'use client';

import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import DashboardPagesLayout from '@/components/core/dashboard-pages-layout/DashboardPagesLayout';
import { FilterStoreUrlSync } from '@/components/common/filters/FilterStoreUrlSync/FilterStoreUrlSync';
import { useLoginRedirect } from '@/components/core/login/utils/loginRedirect';
import { isPrivyOAuthReturn } from '@/components/core/login/utils/privyOAuthReturn';
import {
  filterPool,
  hasUtmValues,
  readCandidatePoolArrival,
  readPoolQuery,
  stripCandidatePoolUtmParams,
  type CandidatePoolArrival,
} from '@/services/jobs/candidate-pool.logic';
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
  const searchParams = useSearchParams();
  const { authToken } = getCookiesFromClient();
  const access = useCandidatePoolAccess();
  const canAccess = Boolean(access.data?.canAccess);
  const pool = useCandidatePool(canAccess);
  const analytics = useJobsAnalytics();
  const [arrival] = useState(() => readCandidatePoolArrival(searchParams));
  const landed = useRef(false);

  const emitLanded = useEffectEvent((outcome: 'sign_in_required' | 'access_denied') => {
    if (landed.current) return;
    landed.current = true;
    analytics.onJobCandidatesPoolLanded({ ...arrival, outcome });
  });

  useEffect(() => {
    if (!authToken) {
      if (isPrivyOAuthReturn()) return;
      emitLanded('sign_in_required');
      loginRedirect({ replace: true });
      return;
    }
    // A failed refetch keeps the last answer. It must not take the list away when the viewer comes back to this tab.
    if ((access.isError && !access.data) || (access.isSuccess && !access.data.canAccess)) {
      emitLanded('access_denied');
      router.replace(PAGE_ROUTES.JOBS);
    }
  }, [authToken, access.isError, access.isSuccess, access.data, loginRedirect, router]);

  useEffect(() => {
    if (pool.error instanceof CandidatePoolHttpError && (pool.error.status === 401 || pool.error.status === 403)) {
      emitLanded('access_denied');
      router.replace(PAGE_ROUTES.JOBS);
    }
  }, [pool.error, router]);

  if (!authToken || !canAccess || !pool.data) return null;

  return (
    <FilterStoreUrlSync store={useCandidatePoolFilterStore} strategy="history" debounceTime={300}>
      <PoolBody data={pool.data} arrival={arrival} />
    </FilterStoreUrlSync>
  );
}

function PoolBody({ data, arrival }: { data: CandidatePoolResponse; arrival: CandidatePoolArrival }) {
  const params = useCandidatePoolFilterStore((state) => state.params);
  const setParam = useCandidatePoolFilterStore((state) => state.setParam);
  const query = readPoolQuery(params);
  const shown = useMemo(() => filterPool(data.candidates, query), [data.candidates, query]);
  const openUid = params.get('open');
  const open = shown.find((candidate) => candidate.uid === openUid) ?? null;
  const analytics = useJobsAnalytics();
  const viewed = useRef(false);

  const recordView = useEffectEvent(() => {
    // A profile link opens in its own tab, so it is not an arrival on the list. The profile records its own event.
    if (open && !hasUtmValues(arrival)) return;
    analytics.onJobCandidatesPoolLanded({ ...arrival, outcome: 'allowed' });
    analytics.onJobCandidatesPoolViewed({ candidate_count: data.candidates.length, ...arrival });
    stripCandidatePoolUtmParams();
  });

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    recordView();
  }, [arrival, data.candidates.length]);

  const onStep = (uid: string) => {
    setParam('open', uid);
    window.scrollTo(0, 0);
  };

  if (open) {
    return (
      <CandidateProfileView shown={shown} candidate={open} onOpen={onStep} onBack={() => setParam('open', undefined)} />
    );
  }

  return (
    <DashboardPagesLayout
      filters={<CandidatePoolFilters candidates={data.candidates} leadTeams={data.leadTeams} />}
      content={<CandidatePoolContent candidates={data.candidates} leadTeams={data.leadTeams} />}
    />
  );
}
