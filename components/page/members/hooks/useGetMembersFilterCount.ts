import { useFilterStore } from '@/services/members/store';
import { useFilterCount } from '@/services/filters';

const DEMO_DAY_FILTER_PARAMS: readonly string[] = ['search', 'industry', 'stage', 'program', 'activity'];

const isCountedFilter = (key: string, value: string) => DEMO_DAY_FILTER_PARAMS.includes(key) && value.trim() !== '';

/**
 * Get count of active filters for demo day, which keeps its filters in the members store. The members page counts
 * `useActiveMemberFilters`.
 *
 * The store holds the whole address, so only the demo day's own filters count, not the utm params of a link (LAB-3838).
 */
export function useGetMembersFilterCount() {
  return useFilterCount(useFilterStore, { shouldCount: isCountedFilter });
}
