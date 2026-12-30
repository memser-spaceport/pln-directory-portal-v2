'use client';

import clsx from 'clsx';
import type { ReactNode } from 'react';

import { CloseIcon } from '@/components/icons';
import { AppliedFilterChips } from '@/components/common/filters/AppliedFilterChips';
import { FilterSearchInput } from '@/components/common/filters/FilterSearchInput';
import { FiltersSidePanel } from '@/components/common/filters/FiltersSidePanel';
import { FilterSection } from '@/components/common/filters/FilterSection';
import { GenericCheckboxList } from '@/components/common/filters/GenericCheckboxList';
import { GenericFilterToggle } from '@/components/common/filters/GenericFilterToggle';
import { createFilterGetter } from '@/services/teams/utils/createFilterGetter';
import { decodeFilterValues, encodeFilterValues } from '@/services/filters';
import {
  appliedChips,
  countAppliedFilters,
  FACET_KEYS,
  goingFilterLabel,
  facetLabel,
  facetOptions,
  readFilters,
  type Chip,
  type FacetKey,
} from '@/services/events/all-events.filters';
import { useAllEventsFilterStore } from '@/services/events/all-events-filters.store';
import type { AllEventsItem } from '@/services/events/all-events.types';

import { SidebarIcon } from './icons';
import { eventsText } from './SideTiles/tileText';
import s from './AllEventsPage.module.scss';

/** Topic and Host can hold many values, so they get a search box and show 5 at first; there are 4 focus areas. */
const FACETS: Record<FacetKey, { title: string; label?: string; placeholder?: string; searchable?: boolean }> = {
  mode: { title: 'Mode' },
  access: { title: 'Access type' },
  focus: { title: 'Focus area' },
  topic: { title: 'Topic', label: 'Search or select a topic', placeholder: 'E.g. AI', searchable: true },
  city: { title: 'City' },
  host: { title: 'Host', label: 'Search or select a host', placeholder: 'E.g. Protocol Labs', searchable: true },
};

interface RailProps {
  /** Every live and upcoming event, or every past one on Past (LAB-3418): each option's count is over these. */
  events: AllEventsItem[];
  /** The Focus area options' events, when they are not `events`: a past month in Calendar (LAB-3540 QA). */
  focusEvents?: AllEventsItem[];
  /** Signed in: "Events I'm going to" shows, with how many. Null signed out. */
  goingCount: number | null;
  /** On Past it reads "Events I went to" (P14); the param stays `going`. */
  past?: boolean;
  /** Phones: the sheet's own close. */
  onClose?: () => void;
  /** Desktop: the rail starts open; its header carries the way to close it. */
  onHide?: () => void;
  /** Clears the filters only, so the view and an open drawer stay. */
  onClear: () => void;
  /** The City filter now holds exactly this one city (for analytics). */
  onCityPicked?: (city: string) => void;
}

/**
 * The left rail, built as Teams and Members build theirs: a FiltersSidePanel ("Filters", applied count, Clear All)
 * with a title-less search, then one section per filter (LAB-3540 section 0.4): Focus area, Host, City, Topic, Mode,
 * Access type, and Show last ("Events I'm going to", "Featured events"). A facet with fewer than two values in the events is left out, unless
 * it is applied. "Featured events" is left out when no event is featured, unless it is applied.
 */
export function AllEventsFilterRail({
  events,
  focusEvents = events,
  goingCount,
  past = false,
  onClose,
  onHide,
  onClear,
  onCityPicked,
}: RailProps) {
  const goingLabel = goingFilterLabel(past);
  const { params } = useAllEventsFilterStore();
  const applied = readFilters(params);
  const showGoing = goingCount !== null;
  const showFeatured = applied.featured || events.some((event) => event.featured);

  return (
    <FiltersSidePanel
      onClose={onClose}
      clearParams={onClear}
      appliedFiltersCount={countAppliedFilters(params)}
      actionsSlot={
        onHide ? (
          <button type="button" className={s.hide} onClick={onHide} aria-label="Hide filters" title="Hide filters">
            <SidebarIcon />
          </button>
        ) : undefined
      }
    >
      <FilterSection>
        <FilterSearchInput
          filterStore={useAllEventsFilterStore}
          label="Search events"
          placeholder="Events, hosts, cities or topics"
        />
      </FilterSection>

      {FACET_KEYS.map((key) => {
        const options = facetOptions(key === 'focus' ? focusEvents : events, key);
        if (options.length < 2 && !applied[key].length) return null;
        // An applied value that no event has any more still shows ticked; here so a focus area shows its name, not its code.
        const gone = applied[key].filter((value) => !options.some((o) => o.value === value));
        const listed = [...options, ...gone.map((value) => ({ value, disabled: false }))];
        const { title, label, placeholder, searchable } = FACETS[key];
        // Past's Host list is long, so it starts at 5 with "Show all" (LAB-3552). Its own key per tab makes the list
        // start again on a tab switch; the picked hosts stay, because the address holds them.
        const startShort = past && key === 'host';
        return (
          <FilterSection key={key} title={title}>
            <GenericCheckboxList
              key={key === 'host' ? `host:${past ? 'past' : 'live'}` : key}
              label={label}
              paramKey={key}
              placeholder={placeholder}
              hideSearch={!searchable}
              filterStore={useAllEventsFilterStore}
              useGetDataHook={createFilterGetter(listed, { formatLabel: (o) => facetLabel(key, o.value) })}
              defaultItemsToShow={searchable ? 5 : 10}
              collapsible={searchable}
              defaultExpanded={!startShort}
              onChange={key === 'city' ? (_, values) => values.length === 1 && onCityPicked?.(values[0]) : undefined}
            />
          </FilterSection>
        );
      })}
      {(showGoing || showFeatured) && (
        <FilterSection title="Show">
          {showGoing && (
            <GenericFilterToggle
              label={goingCount ? `${goingLabel} (${goingCount})` : goingLabel}
              paramKey="going"
              filterStore={useAllEventsFilterStore}
            />
          )}
          {showFeatured && (
            <GenericFilterToggle label="Featured events" paramKey="featured" filterStore={useAllEventsFilterStore} />
          )}
        </FilterSection>
      )}
    </FiltersSidePanel>
  );
}

/** Focus areas and cities alone have "Save as calendar" in the view's header, so their chips have none beside them. */
const isQuick = (chip: Chip) => chip.key === 'focus' || chip.key === 'city';

const chipId = (chip: Chip) => `${chip.key}:${chip.value ?? ''}`;

interface AppliedChipsProps {
  /** The page's state, as the page itself has it. */
  params: URLSearchParams;
  /** On Past, "Events I went to" (P14). */
  past?: boolean;
  onClear: () => void;
  /** After "Clear all", with a chip other than a focus area or city: "Save as calendar" (LAB-3666). */
  extra?: ReactNode;
}

/** Every applied filter as a chip, and what a press on one does. */
function useAppliedChips(params: URLSearchParams, past: boolean) {
  const { setParam } = useAllEventsFilterStore();
  const chips = appliedChips(params, null, past);
  const remove = (chip: Chip) => {
    if (chip.value === undefined) return setParam(chip.key, undefined);
    const rest = decodeFilterValues(params.get(chip.key)).filter((v) => v !== chip.value);
    setParam(chip.key, rest.length ? encodeFilterValues(rest) : undefined);
  };
  return { chips, remove, quickOnly: chips.every(isQuick) };
}

/**
 * From 1024px, while the rail is closed, applied filters show as removable chips, so filtering is never invisible, with
 * "Clear all" for any pick: the filter row has no "All" pill to undo a focus area or a city (LAB-3750). Below it they
 * are in the sticky head (`StickyAppliedChips`).
 */
export function AppliedChips({
  params,
  railOpen,
  past = false,
  onClear,
  extra,
}: AppliedChipsProps & { railOpen: boolean }) {
  const { chips, remove, quickOnly } = useAppliedChips(params, past);
  if (!chips.length) return null;
  return (
    <div className={clsx(s.chips, railOpen && s.chipsRailOpen)} role="group" aria-label="Applied filters">
      {chips.map((chip) => (
        <button
          key={chipId(chip)}
          type="button"
          className={s.chip}
          onClick={() => remove(chip)}
          aria-label={`Remove filter ${chip.label}`}
        >
          {chip.label}
          <CloseIcon width={12} height={12} className={s.chipX} />
        </button>
      ))}
      <button type="button" className={s.clear} onClick={onClear}>
        Clear all
      </button>
      {!quickOnly && extra}
    </div>
  );
}

/**
 * Below 1024px the applied filters are the sticky head's last row (LAB-3823): the count of the tab on show, then every
 * filter as a chip on one line that scrolls sideways. Focus areas and cities have chips here too, as their pills slide
 * away on the way down. With no filter there is no row, but it stays mounted: the chips hand the focus on when the last
 * one goes.
 */
export function StickyAppliedChips({
  params,
  past = false,
  count,
  onClear,
  onEmptied,
  extra,
}: AppliedChipsProps & {
  /** The events that match; null while they load. */
  count: number | null;
  onEmptied: () => void;
}) {
  const { chips, remove, quickOnly } = useAppliedChips(params, past);
  return (
    <div className={clsx(s.stickyChips, !chips.length && s.stickyChipsNone)}>
      <span className={s.stickyCount} aria-live="polite">
        {chips.length > 0 && count !== null && eventsText(count)}
      </span>
      <AppliedFilterChips
        chips={chips.map((chip) => ({ id: chipId(chip), label: chip.label, onRemove: () => remove(chip) }))}
        clearAllFrom={1}
        isScrolling
        onClearAll={onClear}
        onEmptied={onEmptied}
        extra={!quickOnly && extra}
      />
    </div>
  );
}
