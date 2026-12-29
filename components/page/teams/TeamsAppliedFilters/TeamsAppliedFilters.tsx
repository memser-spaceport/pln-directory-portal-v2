'use client';

import { useSearchParams } from 'next/navigation';

import { AppliedFiltersBar } from '@/components/common/filters/AppliedFiltersBar';
import { useTeamsFilterHydration } from '@/services/teams/useTeamsFilterHydration';
import type { ITeamsSearchParams } from '@/types/teams.types';

import { useActiveTeamFilters } from '../hooks/useActiveTeamFilters';
import { PILL_FILTER_IDS, PILL_LABELS } from '../TeamsQuickFilters/constants';
import { usePressedTeamPills } from './hooks/usePressedTeamPills';

import s from './TeamsAppliedFilters.module.scss';

interface Props {
  totalTeams: number;
  /** The filters of the list on screen, whose total this is. */
  shownSearchParams: ITeamsSearchParams;
  /** The list on screen is still the previous filters'. */
  isListStale: boolean;
  onEmptied: () => void;
}

/** The count and the filter chips that head the teams list. */
export function TeamsAppliedFilters(props: Props) {
  const { totalTeams, shownSearchParams, isListStale, onEmptied } = props;

  // The server and the first render show the URL's own filters, so the bar does not push the list down once the URL is
  // read into the store.
  const isHydrated = useTeamsFilterHydration((state) => state.isHydrated);
  const searchParams = useSearchParams();
  const urlParams = isHydrated ? undefined : searchParams;

  const { filters, remove, clear } = useActiveTeamFilters(urlParams);
  const { pressedPill, shownPill } = usePressedTeamPills(shownSearchParams, urlParams);

  // The pressed pill is on screen above, so it is no chip: the count names it.
  const chipFilters = filters.filter((filter) => !pressedPill || filter.id !== PILL_FILTER_IDS[pressedPill]);
  const noun = totalTeams === 1 ? 'team' : 'teams';

  return (
    <AppliedFiltersBar
      className={s.bar}
      count={`${totalTeams} ${noun}${shownPill ? ` in ${PILL_LABELS[shownPill]}` : ''}`}
      isCountStale={isListStale}
      chips={chipFilters.map((filter) => ({ id: filter.id, label: filter.label, onRemove: () => remove(filter) }))}
      onClearAll={clear}
      onEmptied={onEmptied}
      isShown={filters.length > 0}
    />
  );
}
