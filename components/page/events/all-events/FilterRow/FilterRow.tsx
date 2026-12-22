import clsx from 'clsx';

import { FocusPills } from '@/components/page/events/focus-areas/FocusPills';
import FilterCount from '@/components/ui/filter-count';

import page from '../AllEventsPage.module.scss';
import { SlidersIcon } from '../icons';
import { LocationPicker } from '../LocationPicker/LocationPicker';
import type { LocationOption } from '../LocationPills/cities';
import s from './FilterRow.module.scss';

/**
 * The one filter row under the toolbar from 1024px (LAB-3750, the prototype's calm bar): the location picker, a hairline,
 * the four focus areas and, at the far right, "More filters", the rail's door, with the count of what this row doesn't
 * show. It never wraps: the areas scroll sideways when short of room. Below 1024px the pill rows and the Filters bar
 * stay as they were.
 */
export function FilterRow({
  locationOptions,
  locationTotal,
  cities,
  onCitiesChange,
  onLocationOpenChange,
  focusCounts,
  focus,
  onFocusChange,
  moreFilterCount,
  railOpen,
  onToggleRail,
}: {
  /** The tab's cities, busiest first. */
  locationOptions: LocationOption[];
  /** Every event of the tab before filters, online ones too: what "Anywhere" shows; null until they are in. */
  locationTotal: number | null;
  /** The cities in `?city=`. */
  cities: string[];
  onCitiesChange: (cities: string[]) => void;
  onLocationOpenChange: (open: boolean) => void;
  focusCounts: Map<string, number>;
  /** The codes in `?focus=`. */
  focus: string[];
  onFocusChange: (codes: string[]) => void;
  /** The applied filters but Focus area and City. */
  moreFilterCount: number;
  railOpen: boolean;
  onToggleRail: () => void;
}) {
  return (
    <div className={s.row} data-testid="events-filter-row">
      <LocationPicker
        options={locationOptions}
        total={locationTotal}
        selected={cities}
        onChange={onCitiesChange}
        onOpenChange={onLocationOpenChange}
      />
      <span className={s.divider} aria-hidden />
      <FocusPills bar counts={focusCounts} selected={focus} onChange={onFocusChange} />
      <button
        type="button"
        className={clsx(page.filtersBtn, railOpen && page.filtersBtnOpen, s.moreFilters)}
        aria-pressed={railOpen}
        aria-controls="events-filters"
        onClick={onToggleRail}
      >
        <SlidersIcon />
        More filters
        {moreFilterCount > 0 && <FilterCount count={moreFilterCount} />}
      </button>
    </div>
  );
}
