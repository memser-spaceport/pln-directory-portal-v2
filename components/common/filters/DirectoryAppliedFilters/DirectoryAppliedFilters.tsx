import type { ActiveFilter } from '@/services/filters/activeFilters';

import { AppliedFiltersBar } from '../AppliedFiltersBar';

import s from './DirectoryAppliedFilters.module.scss';

interface Props {
  total: number;
  noun: { one: string; other: string };
  /** The list on screen is still the previous filters'. */
  isListStale: boolean;
  filters: ActiveFilter[];
  /** The filter of the pressed pill. The pill is on screen above, so it is no chip: the count names it. */
  pressedFilterId?: string;
  /** The name of the pill the list on screen is for. */
  shownPillLabel?: string;
  onRemove: (filter: ActiveFilter) => void;
  onClearAll: () => void;
  onEmptied: () => void;
  /** Where the bar sticks and how far it reaches, for a list column that is not as wide as Teams' and Members'. */
  className?: string;
}

/** The count and the filter chips that head a directory list (Teams, Members, Projects). */
export function DirectoryAppliedFilters(props: Props) {
  const {
    total,
    noun,
    isListStale,
    filters,
    pressedFilterId,
    shownPillLabel,
    onRemove,
    onClearAll,
    onEmptied,
    className = s.bar,
  } = props;

  const count = `${total} ${total === 1 ? noun.one : noun.other}`;

  return (
    <AppliedFiltersBar
      className={className}
      count={shownPillLabel ? `${count} in ${shownPillLabel}` : count}
      isCountStale={isListStale}
      chips={filters
        .filter((filter) => filter.id !== pressedFilterId)
        .map((filter) => ({ id: filter.id, label: filter.label, onRemove: () => onRemove(filter) }))}
      onClearAll={onClearAll}
      onEmptied={onEmptied}
      isShown={filters.length > 0}
    />
  );
}
