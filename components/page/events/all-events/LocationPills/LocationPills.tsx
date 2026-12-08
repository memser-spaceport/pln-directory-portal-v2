'use client';

import clsx from 'clsx';
import { useState } from 'react';

import pills from '@/components/page/events/focus-areas/FocusPills.module.scss';

import s from './LocationPills.module.scss';

/** How many cities show before "+N cities". */
export const LOCATION_PILLS_SHOWN = 6;

export interface LocationOption {
  /** The city as the City filter keeps it. */
  value: string;
  count: number;
}

/**
 * The location pills under the focus area pills (LAB-3576, the prototype's `LocationRow` of 2026-12-08, from the R&D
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
  const isOn = (value: string) => selected.some((city) => city.toLowerCase() === value.toLowerCase());
  // A city picked from a link or the rail with no event in this tab still shows, on, at 0.
  const missing = selected
    .filter((city) => !options.some((o) => o.value.toLowerCase() === city.toLowerCase()))
    .map((value) => ({ value, count: 0 }));
  const cities = [...options, ...missing];
  const shown = expanded
    ? cities
    : [...cities.slice(0, LOCATION_PILLS_SHOWN), ...cities.slice(LOCATION_PILLS_SHOWN).filter((o) => isOn(o.value))];
  const hidden = cities.length - shown.length;
  const toggle = (value: string) =>
    onChange(
      isOn(value) ? selected.filter((city) => city.toLowerCase() !== value.toLowerCase()) : [...selected, value],
    );

  return (
    <div className={pills.row} role="group" aria-label="Location">
      <button
        type="button"
        className={clsx(pills.pill, !selected.length && pills.active)}
        aria-pressed={!selected.length}
        onClick={() => selected.length && onChange([])}
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden className={s.pin}>
          <path
            d="M8 14s4.5-4.1 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 9.9 8 14 8 14Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="6.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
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
            onClick={() => toggle(value)}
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
