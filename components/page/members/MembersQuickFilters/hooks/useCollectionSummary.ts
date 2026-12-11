import { CollectionSummaryData } from '@/components/page/DirectoryCollections/types';
import { ALL_PILL } from '@/components/page/DirectoryCollections/constants';
import { getVisibleStats } from '@/components/page/DirectoryCollections/utils/getVisibleStats';

import { PillParamsByKey, QuickFilterKey } from '../types';
import { STAT_LABELS, STAT_ORDER } from '../constants';
import { getSummaryHeading } from '../utils/getSummaryHeading';
import { toMembersSearchQuery } from '../utils/toMembersSearchQuery';
import { useGetMembersStats } from './useGetMembersStats';

interface Input {
  activePill: QuickFilterKey | null;
  pillParamsByKey: PillParamsByKey;
  isPillPending: boolean;
}

/** The chosen pill's header: its title and description, and the stats of the pill's own params (search ignored). */
export function useCollectionSummary(input: Input): CollectionSummaryData | undefined {
  const { activePill, pillParamsByKey, isPillPending } = input;

  const pillKey = activePill === ALL_PILL ? null : activePill;
  const stats = useGetMembersStats(pillKey ? toMembersSearchQuery(pillParamsByKey[pillKey]) : undefined);

  if (isPillPending) {
    return { isLoading: true };
  }

  if (!pillKey) {
    return undefined;
  }

  return {
    heading: getSummaryHeading(pillKey),
    stats: stats.data ? getVisibleStats({ stats: stats.data, order: STAT_ORDER, labels: STAT_LABELS }) : undefined,
    isLoading: stats.isLoading,
  };
}
