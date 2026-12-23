'use client';

import clsx from 'clsx';
import { useState } from 'react';

import pills from '@/components/page/events/focus-areas/FocusPills.module.scss';

import { isCityPicked, toggleCity, withPickedCities, type LocationOption } from './cities';
import { PinIcon } from './PinIcon';
import s from './LocationPills.module.scss';

/** How many cities show before "+N cities". */
export const LOCATION_PILLS_SHOWN = 6;

/**
 * Below 1024px (from there the filter row's location picker has the cities, LAB-3750): the location pills under the
 * focus area pills (LAB-3576, the prototype's `LocationRow` of 2026-12-08, from the R&D
 * mock's location strip): "All locations" with the pin, then the cities with in-person or hybrid events in the tab on
 * show, the busiest first, each with its count. The first six show; "+N cities" shows the rest in place. A picked city
 * never hides behind "+N". It is the City filter itself, so the page keeps it in `?city=`; more than one can be on.
 */
export function LocationPills({
  options,
  selected,
  onChange,
}: {
  /** The tab's cities, busiest first (the rail's City facet order). */
  options: LocationOption[];
  /** The cities in `?city=`. */
  selected: string[];
  onChange: (cities: string[]) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isOn = (value: string) => isCityPicked(selected, value);
  // A city picked from a link or the rail with no event in this tab still shows, on, at 0.
  const cities = withPickedCities(options, selected);
  const shown = expanded
    ? cities
    : [...cities.slice(0, LOCATION_PILLS_SHOWN), ...cities.slice(LOCATION_PILLS_SHOWN).filter((o) => isOn(o.value))];
  const hidden = cities.length - shown.length;

  return (
    <div className={pills.row} role="group" aria-label="Location">
      <button
        type="button"
        className={clsx(pills.pill, !selected.length && pills.active)}
        aria-pressed={!selected.length}
        onClick={() => selected.length && onChange([])}
      >
        <PinIcon className={s.pin} />
        All locations
      </button>
      {shown.map(({ value, count }) => {
        const on = isOn(value);
        return (
          <button
            key={value}
            type="button"
            className={clsx(pills.pill, on && pills.active)}
            aria-pressed={on}
            onClick={() => onChange(toggleCity(selected, value))}
          >
            {value} <span className={pills.count}>{count}</span>
          </button>
        );
      })}
      {hidden > 0 && (
        <button type="button" className={s.more} onClick={() => setExpanded(true)}>
          +{hidden} {hidden === 1 ? 'city' : 'cities'}
        </button>
      )}
    </div>
  );
}
