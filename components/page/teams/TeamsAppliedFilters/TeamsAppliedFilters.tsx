'use client';

import { useSearchParams } from 'next/navigation';

import { DirectoryAppliedFilters } from '@/components/common/filters/DirectoryAppliedFilters';
import { useTeamsFilterHydration } from '@/services/teams/useTeamsFilterHydration';
import type { IUserInfo } from '@/types/shared.types';
import type { ITeamsSearchParams } from '@/types/teams.types';

import { useActiveTeamFilters } from '../hooks/useActiveTeamFilters';
import { PILL_FILTER_IDS, PILL_LABELS } from '../TeamsQuickFilters/constants';
import { usePressedTeamPills } from './hooks/usePressedTeamPills';

const TEAMS_NOUN = { one: 'team', other: 'teams' };

interface Props {
  totalTeams: number;
  /** The filters of the list on screen, whose total this is. */
  shownSearchParams: ITeamsSearchParams;
  /** The list on screen is still the previous filters'. */
  isListStale: boolean;
  onEmptied: () => void;
  userInfo?: IUserInfo;
}

/** The count and the filter chips that head the teams list. */
export function TeamsAppliedFilters(props: Props) {
  const { totalTeams, shownSearchParams, isListStale, onEmptied, userInfo } = props;

  // The server and the first render show the URL's own filters, so the bar does not push the list down once the URL is
  // read into the store.
  const isHydrated = useTeamsFilterHydration((state) => state.isHydrated);
  const searchParams = useSearchParams();
  const urlParams = isHydrated ? undefined : searchParams;

  const { filters, remove, clear } = useActiveTeamFilters(urlParams, userInfo);
  const { pressedPill, shownPill } = usePressedTeamPills(shownSearchParams, urlParams);

  return (
    <DirectoryAppliedFilters
      total={totalTeams}
      noun={TEAMS_NOUN}
      isListStale={isListStale}
      filters={filters}
      pressedFilterId={pressedPill ? PILL_FILTER_IDS[pressedPill] : undefined}
      shownPillLabel={shownPill ? PILL_LABELS[shownPill] : undefined}
      onRemove={remove}
      onClearAll={clear}
      onEmptied={onEmptied}
    />
  );
}
