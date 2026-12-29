'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { ITeamsSearchParams } from '@/types/teams.types';
import {
  fetchFiltersData,
  fetchFocusAreas,
  fetchFundingStages,
  fetchIndustryTags,
  fetchMembershipSource,
  fetchCommunityAffiliations,
} from '../teamsApi';
import { processFilters } from '@/utils/team.utils';

export function useTeamsFilters(searchParams: ITeamsSearchParams) {
  // Fetch filters data
  const {
    data: filtersData,
    isLoading: isLoadingFilters,
    isError: isFiltersError,
  } = useQuery({
    queryKey: ['teams', 'filters'],
    queryFn: () => fetchFiltersData(),
    staleTime: Infinity,
    gcTime: Infinity,
  });

  // Fetch focus areas - using dynamic approach based on searchParams.
  // The only key that changes with the filters: keep the last counts while the new ones load, so a filter change does
  // not swap the rail and the phone sheet for the skeleton (LAB-3653). A first load with no data still shows it.
  const {
    data: focusAreasData,
    isLoading: isLoadingFocusAreas,
    isError: isFocusAreasError,
  } = useQuery({
    queryKey: ['teams', 'focus-areas', searchParams],
    queryFn: () => fetchFocusAreas(searchParams),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const {
    data: membershipSourceData,
    isLoading: isLoadingMembershipSourceData,
    isError: isMembershipSourceError,
  } = useQuery({
    queryKey: ['teams', 'membership-source'],
    queryFn: () => fetchMembershipSource(searchParams),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const {
    data: industryTags,
    isLoading: isLoadingIndustryTags,
    isError: isIndustryTagsError,
  } = useQuery({
    queryKey: ['teams', 'industry-tags'],
    queryFn: () => fetchIndustryTags(searchParams),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const {
    data: fundingStages,
    isLoading: isLoadingFundingStages,
    isError: isFundingStagesError,
  } = useQuery({
    queryKey: ['teams', 'funding-stages'],
    queryFn: () => fetchFundingStages(searchParams),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const {
    data: communityAffiliationsData,
    isLoading: isLoadingCommunityAffiliations,
    isError: isCommunityAffiliationsError,
  } = useQuery({
    queryKey: ['teams', 'community-affiliations'],
    queryFn: () => fetchCommunityAffiliations(searchParams),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  // Process filter values
  const filterValues = useMemo(() => {
    if (!filtersData || !focusAreasData) {
      return undefined;
    }

    const processed = processFilters({
      searchParams,
      formattedValuesByFilter: filtersData,
      formattedAvailableValuesByFilter: filtersData,
      focusAreaData: focusAreasData.data,
      membershipSourceData: membershipSourceData?.data || [],
      communityAffiliationsData: communityAffiliationsData?.data || [],
      industryTags: industryTags?.data || [],
      fundingStages: fundingStages?.data || [],
    });

    // Handle 'all' asks selection
    if (searchParams?.asks === 'all') {
      processed.asks.forEach((ask) => {
        if (!ask.disabled) {
          ask.selected = true;
        }
      });
    }

    return processed;
  }, [
    fundingStages,
    industryTags,
    searchParams,
    filtersData,
    focusAreasData,
    membershipSourceData,
    communityAffiliationsData,
  ]);

  return {
    filterValues,
    isLoading:
      isLoadingFilters ||
      isLoadingFocusAreas ||
      isLoadingMembershipSourceData ||
      isLoadingCommunityAffiliations ||
      isLoadingIndustryTags ||
      isLoadingFundingStages,
    isError:
      isFiltersError ||
      isFocusAreasError ||
      isMembershipSourceError ||
      isCommunityAffiliationsError ||
      isIndustryTagsError ||
      isFundingStagesError,
  };
}
