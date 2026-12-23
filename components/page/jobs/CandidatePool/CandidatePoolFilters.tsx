'use client';

import { useMemo } from 'react';

import { FiltersSidePanel } from '@/components/common/filters/FiltersSidePanel';
import { FilterSection } from '@/components/common/filters/FilterSection';
import { GenericCheckboxList } from '@/components/common/filters/GenericCheckboxList';
import { SearchInput } from '@/components/common/filters/SearchInput';
import type { CandidatePoolItem, CandidatePoolLeadTeam } from '@/schema/candidate-pool';
import { createFilterGetter } from '@/services/teams/utils/createFilterGetter';
import { JOB_SEARCH_STATUS_OPTIONS, jobSearchStatusDisplayLabel } from '@/services/jobs/job-board-viewer';
import {
  POOL_CV_OPTIONS,
  candidateCvValue,
  candidateHaystack,
  cvFilterLabel,
  matchesRoleKeywords,
  poolFilterCount,
  roleKeywords,
} from '@/services/jobs/candidate-pool.logic';
import { decodeFilterValues } from '@/services/filters/decodeFilterValues';
import { useCandidatePoolFilterStore } from '@/services/jobs/candidatePoolStore';

import { useCvFilterTracking } from './useCvFilterTracking';

const STATUS_OPTIONS = JOB_SEARCH_STATUS_OPTIONS.filter((option) => option.value !== 'not-looking');

export function CandidatePoolFilters({
  candidates,
  leadTeams,
  onClose,
}: {
  candidates: CandidatePoolItem[];
  leadTeams: CandidatePoolLeadTeam[];
  onClose?: () => void;
}) {
  const params = useCandidatePoolFilterStore((state) => state.params);
  const setParam = useCandidatePoolFilterStore((state) => state.setParam);
  const appliedFiltersCount = poolFilterCount(params);
  const { onCvChanged, clearAll } = useCvFilterTracking(candidates);

  const teamsWithRoles = leadTeams.filter((team) => team.openRoles.length > 0);
  const roleTitle = teamsWithRoles.length === 1 ? `${teamsWithRoles[0].name}'s open roles` : "Your teams' open roles";
  const roles = useMemo(
    () => [...new Set(leadTeams.flatMap((team) => team.openRoles.map((role) => role.title)))],
    [leadTeams],
  );

  const getRoles = useMemo(
    () =>
      createFilterGetter(
        roles.map((value) => ({
          value,
          disabled: false,
          count: candidates.filter((item) => matchesRoleKeywords(candidateHaystack(item), roleKeywords(value))).length,
        })),
      ),
    [roles, candidates],
  );

  const getSkills = useMemo(() => {
    const counts = new Map<string, number>();
    for (const candidate of candidates) {
      for (const skill of candidate.skills) counts.set(skill, (counts.get(skill) ?? 0) + 1);
    }
    const items = [...counts.entries()]
      .map(([value, count]) => ({ value, disabled: false, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
    return createFilterGetter(items);
  }, [candidates]);

  const getStatuses = useMemo(
    () =>
      createFilterGetter(
        STATUS_OPTIONS.map((option) => ({
          value: option.value,
          disabled: false,
          count: candidates.filter((item) => item.jobSearchStatus === option.value).length,
        })),
        { formatLabel: (item) => jobSearchStatusDisplayLabel(item.value) },
      ),
    [candidates],
  );

  const getCvOptions = useMemo(
    () =>
      createFilterGetter(
        POOL_CV_OPTIONS.map((option) => ({
          value: option.value,
          disabled: false,
          count: candidates.filter((item) => candidateCvValue(item) === option.value).length,
        })),
        { formatLabel: (item) => cvFilterLabel(item.value) },
      ),
    [candidates],
  );

  const getCountries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const candidate of candidates) {
      if (!candidate.country) continue;
      counts.set(candidate.country, (counts.get(candidate.country) ?? 0) + 1);
    }
    const items = [...counts.entries()]
      .map(([value, count]) => ({ value, disabled: false, count }))
      .sort((a, b) => a.value.localeCompare(b.value));
    return createFilterGetter(items);
  }, [candidates]);

  return (
    <FiltersSidePanel onClose={onClose} clearParams={clearAll} appliedFiltersCount={appliedFiltersCount} hideFooter>
      <FilterSection title="Search for a Candidate">
        <SearchInput
          value={params.get('q') ?? ''}
          onChange={(value: string) => setParam('q', value.trim() || undefined)}
          placeholder="Search by name, skill, or role"
        />
      </FilterSection>
      {roles.length > 0 && (
        <FilterSection title={roleTitle} description="People whose profile or CV fits the role">
          <GenericCheckboxList
            paramKey="role"
            placeholder="Search roles..."
            filterStore={useCandidatePoolFilterStore}
            useGetDataHook={getRoles}
            hideSearch
          />
        </FilterSection>
      )}
      <FilterSection title="CV">
        <GenericCheckboxList
          paramKey="cv"
          placeholder="Search CV..."
          filterStore={useCandidatePoolFilterStore}
          useGetDataHook={getCvOptions}
          // `params` is the state before this press: the list calls back after it writes the store.
          onChange={() => onCvChanged(decodeFilterValues(params.get('cv')))}
          hideSearch
        />
      </FilterSection>
      <FilterSection title="Skills">
        <GenericCheckboxList
          paramKey="skill"
          placeholder="Search skills..."
          filterStore={useCandidatePoolFilterStore}
          useGetDataHook={getSkills}
        />
      </FilterSection>
      <FilterSection title="Job Search Status">
        <GenericCheckboxList
          paramKey="status"
          placeholder="Search status..."
          filterStore={useCandidatePoolFilterStore}
          useGetDataHook={getStatuses}
          hideSearch
        />
      </FilterSection>
      <FilterSection title="Location">
        <GenericCheckboxList
          paramKey="country"
          placeholder="Search locations..."
          filterStore={useCandidatePoolFilterStore}
          useGetDataHook={getCountries}
          hideSearch
        />
      </FilterSection>
    </FiltersSidePanel>
  );
}
