import { PAGE_ROUTES } from '@/utils/constants';
import { CollectionSummaryData, SummaryStat } from '@/components/page/DirectoryCollections/types';
import { ALL_PILL } from '@/components/page/DirectoryCollections/constants';
import { getVisibleStats } from '@/components/page/DirectoryCollections/utils/getVisibleStats';

import { PillKey, PillParamsByKey, QuickFilterKey, StatKey } from '../types';
import { STAT_LABELS, STAT_ORDER } from '../constants';
import { getSummaryHeading } from '../utils/getSummaryHeading';
import { toMembersSearchQuery } from '../utils/toMembersSearchQuery';
import { useGetMembersStats } from './useGetMembersStats';

const COUNTED_LIST_PATHS: Partial<Record<StatKey, string>> = {
  teams: PAGE_ROUTES.TEAMS,
  projects: PAGE_ROUTES.PROJECTS,
};

interface Input {
  activePill: QuickFilterKey | null;
  pillParamsByKey: PillParamsByKey;
}

/** The chosen pill's header: its title and description, and the stats of the pill's own params (search ignored). */
export function useCollectionSummary(input: Input): CollectionSummaryData | undefined {
  const { activePill, pillParamsByKey } = input;

  const pillKey = activePill === ALL_PILL ? null : activePill;
  const stats = useGetMembersStats(pillKey ? toMembersSearchQuery(pillParamsByKey[pillKey]) : undefined);

  if (!pillKey) {
    return undefined;
  }

  return {
    heading: getSummaryHeading(pillKey),
    stats: stats.data
      ? getVisibleStats({ stats: stats.data, order: STAT_ORDER, labels: STAT_LABELS }).map((stat) =>
          withCountedList(stat, pillKey),
        )
      : undefined,
    isLoading: stats.isLoading,
  };
}

/** Teams and Projects open the records the figure counts. Members and Office Hours stay text. */
function withCountedList(stat: SummaryStat, pillKey: PillKey): SummaryStat {
  const path = COUNTED_LIST_PATHS[stat.key as StatKey];
  if (!path) {
    return stat;
  }
  const source = pillKey === 'recent' ? 'recent' : pillKey;
  return { ...stat, href: `${path}?memberCollection=${source}` };
}
