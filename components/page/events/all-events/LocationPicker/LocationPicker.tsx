'use client';

import clsx from 'clsx';
import { Popover } from '@base-ui-components/react/popover';
import { useState } from 'react';

import menu from '@/components/common/filters/SortDropdown/SortDropdown.module.scss';
import pills from '@/components/page/events/focus-areas/FocusPills.module.scss';

import { withPickedCities, type LocationOption } from '../LocationPills/cities';
import { PinIcon } from '../LocationPills/PinIcon';
import { LocationMenu } from './LocationMenu';
import s from './LocationPicker.module.scss';

/**
 * The filter row's location (LAB-3750, the prototype's LocationPicker): one pin pill, "Anywhere" or the picked city and
 * "+N", that opens the cities. It is the City filter itself (`?city=`), as the rail's City section.
 */
export function LocationPicker({
  options,
  total,
  selected,
  onChange,
}: {
  /** The tab's cities, busiest first. */
  options: LocationOption[];
  /** Every event of the tab before filters. */
  total: number;
  /** The cities in `?city=`. */
  selected: string[];
  onChange: (cities: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const cities = withPickedCities(options, selected);
  // In the list's own spelling, not the address's.
  const picked = selected.map(
    (city) => cities.find((option) => option.value.toLowerCase() === city.toLowerCase())?.value ?? city,
  );
  const label = !picked.length ? 'Anywhere' : picked.length === 1 ? picked[0] : `${picked[0]} +${picked.length - 1}`;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        className={clsx(pills.pill, pills.barPill, s.trigger, picked.length > 0 && s.picked)}
        aria-label={picked.length ? `Location: ${picked.join(', ')}` : 'Location: anywhere'}
      >
        <PinIcon className={s.pin} />
        {label}
        <svg className={s.caret} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner className={menu.positioner} align="start" sideOffset={6}>
          <Popover.Popup className={clsx(menu.menu, menu.menuStart, s.menu)} aria-label="Location">
            {/* Unmounts with the popup, so the search starts empty each time. */}
            <LocationMenu
              cities={cities}
              total={total}
              selected={selected}
              onChange={onChange}
              onClose={() => setOpen(false)}
            />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
