import { clsx } from 'clsx';
import type { ReactNode } from 'react';

import { Menu } from '@base-ui-components/react/menu';

import { ChevronDownIcon, PlusIcon } from '@/components/icons';

import s from './MobileFilterWrapper.module.scss';

export interface SortOption {
  value: string;
  label: ReactNode;
}

export interface MobileFilterBarProps {
  filterCount: number;
  onFiltersClick: () => void;
  currentSort: string;
  sortOptions: readonly SortOption[];
  onSortChange: (sortValue: string) => void;
  /** Shown before the sort control, e.g. "Sort by:". */
  sortByLabel?: string;
  /** Extra class for that label, e.g. to hide it where a page's sort names are too long for a phone. */
  sortByLabelClassName?: string;
}

/**
 * The "Filters (n)" and sort bar that sticks under the site header below 1024px. `MobileFilterWrapper` pairs it with
 * the filter sheet; Projects, whose sheet is in another slot of the page, uses the bar alone (LAB-3822).
 */
export function MobileFilterBar(props: MobileFilterBarProps) {
  const { filterCount, onFiltersClick, currentSort, sortOptions, onSortChange, sortByLabel, sortByLabelClassName } =
    props;

  return (
    <div className={s.root}>
      <div className={s.header}>
        <button className={s.filtersButton} onClick={onFiltersClick}>
          <PlusIcon color="#455468" /> Filters
          {filterCount > 0 && <span>&nbsp;({filterCount})</span>}
        </button>
        <div className={s.rightSection}>
          {sortByLabel && <span className={clsx(s.sortByLabel, sortByLabelClassName)}>{sortByLabel}</span>}
          <Menu.Root modal={false}>
            <Menu.Trigger className={s.filtersButton}>
              {sortOptions.find((o) => o.value === currentSort)?.label || 'Sort'} <ChevronDownIcon color="#455468" />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner className={s.menuPositioner} align="end" sideOffset={8}>
                <Menu.Popup className={s.menuPopup}>
                  {sortOptions.map((option) => (
                    <Menu.Item
                      key={option.value}
                      className={clsx(s.menuItem, {
                        [s.active]: currentSort === option.value,
                      })}
                      onClick={() => onSortChange(option.value)}
                    >
                      {option.label}
                    </Menu.Item>
                  ))}
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        </div>
      </div>
    </div>
  );
}
