import { CollectionSummaryData } from '@/components/page/DirectoryCollections/types';
import { ALL_PILL } from '@/components/page/DirectoryCollections/constants';
import { getVisibleStats } from '@/components/page/DirectoryCollections/utils/getVisibleStats';

import { QuickFilterKey } from '../types';
import { PILL_PARAMS, STAT_LABELS, STAT_ORDER } from '../constants';
import { getSummaryHeading } from '../utils/getSummaryHeading';
import { toTeamsSearchQuery } from '../utils/toTeamsSearchQuery';
import { useGetTeamsStats } from './useGetTeamsStats';

/** The chosen pill's header: its title and description, and the stats of the pill's own params (search ignored). */
export function useCollectionSummary(activePill: QuickFilterKey | null): CollectionSummaryData | undefined {
  const pillKey = activePill === ALL_PILL ? null : activePill;
  const stats = useGetTeamsStats(pillKey ? toTeamsSearchQuery(PILL_PARAMS[pillKey]) : undefined);

  if (!pillKey) {
    return undefined;
  }

  return {
    heading: getSummaryHeading(pillKey),
    stats: stats.data ? getVisibleStats({ stats: stats.data, order: STAT_ORDER, labels: STAT_LABELS }) : undefined,
    isLoading: stats.isLoading,
  };
}
