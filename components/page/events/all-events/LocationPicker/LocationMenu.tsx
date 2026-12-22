import clsx from 'clsx';
import { type KeyboardEvent, useId, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import field from '@/components/common/filters/FilterSearchInput/FilterSearchInput.module.scss';
import menu from '@/components/common/filters/SortDropdown/SortDropdown.module.scss';
import { CloseIcon, SearchIcon } from '@/components/icons';
import { fold } from '@/services/events/calendar-facet-search';

import { isCityPicked, toggleCity, type LocationOption } from '../LocationPills/cities';
import { CheckMark } from './CheckMark';
import s from './LocationPicker.module.scss';

const SEARCH_LABEL = 'Search by your city';
/** The first row's key; no city has an empty name. */
const ANYWHERE = '';

/**
 * The location picker's popup (LAB-3750): "Search by your city", "Anywhere", then the cities with events, busiest first,
 * as checkboxes, so several can be ticked while it stays open. Typing narrows the cities to the names that hold the text,
 * in any case and with or without accents; "Anywhere" stays. The text is never a filter of its own.
 *
 * The focus stays in the field: Down and Up light a row, Enter presses it, Escape closes the popup (Base UI).
 */
export function LocationMenu({
  cities,
  total,
  selected,
  onChange,
  onClose,
}: {
  /** The tab's cities, busiest first, then the picked ones it has no event in. */
  cities: LocationOption[];
  /** Every event of the tab before filters; null until they are in, and then no count shows. */
  total: number | null;
  selected: string[];
  onChange: (cities: string[]) => void;
  onClose: () => void;
}) {
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<string | null>(null);

  const text = query.trim();
  const shown = text ? cities.filter(({ value }) => fold(value).includes(fold(text))) : cities;
  const rows = [ANYWHERE, ...shown.map(({ value }) => value)];
  const activeIndex = active === null ? -1 : rows.indexOf(active);
  const rowId = (index: number) => `${listId}-${index}`;

  const search = (next: string) => {
    setQuery(next);
    setActive(null);
  };
  // Another text is another list: it opens at its top.
  useLayoutEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [text]);

  const press = (row: string) => {
    if (row !== ANYWHERE) return onChange(toggleCity(selected, row));
    if (selected.length) onChange([]);
    onClose();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (activeIndex >= 0) press(rows[activeIndex]);
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    // With a text, Down goes to the first match, not to "Anywhere" above it.
    const first = text && shown.length ? 1 : 0;
    const next =
      event.key === 'ArrowDown'
        ? activeIndex < 0
          ? first
          : (activeIndex + 1) % rows.length
        : activeIndex <= 0
          ? rows.length - 1
          : activeIndex - 1;
    flushSync(() => setActive(rows[next]));
    // Here, not in an effect: a hover lights a row too, and must not scroll the list under the pointer.
    document.getElementById(rowId(next))?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
  };

  const rowProps = (index: number, on: boolean) => ({
    id: rowId(index),
    role: 'option',
    'aria-selected': on,
    className: clsx(menu.option, s.option, on && s.optionOn, index === activeIndex && s.optionLit),
    onClick: () => press(rows[index]),
    onMouseMove: () => setActive(rows[index]),
  });

  return (
    <>
      <div className={clsx(field.inputContainer, s.search)}>
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? rowId(activeIndex) : undefined}
          autoComplete="off"
          value={query}
          onChange={(event) => search(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={SEARCH_LABEL}
          aria-label={SEARCH_LABEL}
          className={field.input}
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              search('');
              inputRef.current?.focus();
            }}
            className={field.clearButton}
            aria-label="Clear city search"
          >
            <CloseIcon />
          </button>
        ) : (
          <div className={field.inputPrefix}>
            <SearchIcon />
          </div>
        )}
      </div>
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label="Cities"
        aria-multiselectable
        // Chrome makes a scroller a Tab stop of its own; the field drives this one.
        tabIndex={-1}
        className={s.list}
        // A press on a row, or on the scrollbar, leaves the focus in the field.
        onMouseDown={(event) => event.preventDefault()}
        onMouseLeave={() => setActive(null)}
      >
        <div {...rowProps(0, !selected.length)}>
          <span className={s.check} aria-hidden>
            {!selected.length && <CheckMark />}
          </span>
          Anywhere {total !== null && <span className={s.count}>{total}</span>}
        </div>
        <div className={s.separator} aria-hidden />
        {shown.map(({ value, count }, i) => {
          const on = isCityPicked(selected, value);
          return (
            <div key={value} {...rowProps(i + 1, on)}>
              <span className={clsx(s.check, s.box, on && s.boxOn)} aria-hidden>
                {on && <CheckMark />}
              </span>
              {value} {total !== null && <span className={s.count}>{count}</span>}
            </div>
          );
        })}
      </div>
      <div role="status">
        {total !== null && text && !shown.length && <p className={s.none}>No events in {text} yet</p>}
      </div>
    </>
  );
}
