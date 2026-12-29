'use client';

import { AppliedFiltersBar } from '@/components/common/filters/AppliedFiltersBar';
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

  const { filters, remove, clear } = useActiveTeamFilters();
  const { pressedPill, shownPill } = usePressedTeamPills(shownSearchParams);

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
