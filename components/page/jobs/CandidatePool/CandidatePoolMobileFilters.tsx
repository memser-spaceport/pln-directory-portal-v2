'use client';

import { MobileFilterWrapper } from '@/components/common/filters/MobileFilterWrapper';
import type { CandidatePoolItem, CandidatePoolLeadTeam } from '@/schema/candidate-pool';
import { POOL_SORT_OPTIONS, poolFilterCount, type CandidatePoolSort } from '@/services/jobs/candidate-pool.logic';
import { clearCandidatePoolFilters, useCandidatePoolFilterStore } from '@/services/jobs/candidatePoolStore';

import { CandidatePoolFilters } from './CandidatePoolFilters';
import s from './CandidatePoolContent.module.scss';

export function CandidatePoolMobileFilters({
  candidates,
  leadTeams,
}: {
  candidates: CandidatePoolItem[];
  leadTeams: CandidatePoolLeadTeam[];
}) {
  const params = useCandidatePoolFilterStore((state) => state.params);
  const setParam = useCandidatePoolFilterStore((state) => state.setParam);
  const sort = params.get('sort') === 'newest' ? 'newest' : 'complete';

  return (
    <MobileFilterWrapper
      filterCount={poolFilterCount(params)}
      currentSort={sort}
      sortOptions={POOL_SORT_OPTIONS}
      sortByLabel="Sort by:"
      sortByLabelClassName={s.mobileSortLabel}
      onSortChange={(value) => setParam('sort', value === 'complete' ? undefined : (value as CandidatePoolSort))}
      onClearFilters={clearCandidatePoolFilters}
      renderFilter={(onClose) => (
        <CandidatePoolFilters candidates={candidates} leadTeams={leadTeams} onClose={onClose} />
      )}
    />
  );
}
