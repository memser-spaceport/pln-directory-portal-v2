'use client';

import clsx from 'clsx';
import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';

import { Input } from '@/components/common/form/Input';
import { CheckIcon, CloseIcon, SearchIcon } from '@/components/icons';
import m from '@/components/page/deals/SubmitDealModal/SubmitDealModal.module.scss';
import h from '@/components/page/events/event-form/HostNameField.module.scss';
import { useDismiss } from '@/components/page/events/event-form/useDismiss';
import v from '@/components/page/events/event-form/VenueField.module.scss';
import type { AllEventsItem } from '@/services/events/all-events.types';
import {
  CALENDAR_VALUES_MAX,
  cityRows,
  hostRows,
  includesIgnoringCase,
  knownValues,
  type LookupState,
  type SearchFacet,
  searchStatus,
  uniqueIgnoringCase,
} from '@/services/events/calendar-facet-search';
import { HOST_QUERY_MIN_LENGTH, hostQueryLength } from '@/services/events/event-submission.service';
import { useEventFacets } from '@/services/events/hooks/useEventCalendars';
import { useHostSuggestions } from '@/services/events/hooks/useEventSubmission';

import s from './CalendarFacetSearch.module.scss';

const DIRECTORY_DELAY_MS = 300;
/** Between the dropdown and the edge it is brought clear of, and above the group. */
const REVEAL_GAP = 8;

const COPY: Record<SearchFacet, { placeholder: string; list: string; plural: string }> = {
  city: { placeholder: 'Search cities', list: 'Matching cities', plural: 'cities' },
  host: { placeholder: 'Search hosts, members or teams', list: 'Matching hosts', plural: 'hosts' },
};

/** What a lookup has to show. A failed refresh of an answer we hold is not a failure here. */
const lookupState = (query: { data: unknown; isError: boolean; isPlaceholderData?: boolean }): LookupState => {
  if (query.data !== undefined && !query.isPlaceholderData) return 'ready';
  return query.isError ? 'failed' : 'loading';
};

interface Props {
  facet: SearchFacet;
  /** The input's id, for the group's label. */
  id: string;
  /** The modal's live and upcoming events. */
  items: AllEventsItem[];
  /** The calendar's values: their rows have a check, and at 20 the search is off. */
  picked: string[];
  text: string;
  onTextChange: (text: string) => void;
  /**
   * A row was picked, by its name. Text that is not picked never leaves this component. A pick by a click passes the
   * click, so the modal can guard what lies under it; Enter passes none.
   */
  onPick: (name: string, click?: MouseEvent) => void;
  /** What scrolls around the field: it moves so the whole dropdown shows. */
  scroller: RefObject<HTMLElement | null>;
}

/**
 * Search any known city, or any past host, member or team, and pick it from the list (LAB-3713). Pick-only: the dropdown
 * is open exactly while the field has text, the first row is lit, and text left behind is cleared. The rows, their order
 * and the status line are `calendar-facet-search`; the pills below the field are the modal's.
 */
export function CalendarFacetSearch({ facet, id, items, picked, text, onTextChange, onPick, scroller }: Props) {
  const uid = useId();
  const listId = `${uid}-list`;
  const capId = `${uid}-cap`;
  const optionId = (index: number) => `${uid}-option-${index}`;
  const copy = COPY[facet];
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const popup = useRef<HTMLDivElement>(null);

  const wanted = text.trim();
  const open = wanted !== '';
  const count = uniqueIgnoringCase(picked).length;
  const full = count >= CALENDAR_VALUES_MAX;
  // A calendar that opens over the limit needs more than one gone.
  const excess = count - CALENDAR_VALUES_MAX + 1;
  // The lit row by its key, so rows that join above or below never move it; null: the first one.
  const [active, setActive] = useState<string | null>(null);
  const [added, setAdded] = useState('');

  const facets = useEventFacets();
  const listed = facet === 'city' ? facets.data?.cities : facets.data?.hosts;
  const known = useMemo(() => knownValues(facet, items, listed ?? []), [facet, items, listed]);

  // The directory is asked once typing pauses, and only its answer for the text in the field is used.
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (facet !== 'host') return;
    const timer = setTimeout(() => setQuery(wanted), DIRECTORY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [facet, wanted]);
  const directory = useHostSuggestions(query);
  const asksDirectory = facet === 'host' && hostQueryLength(wanted) >= HOST_QUERY_MIN_LENGTH;
  const directoryState: LookupState = !asksDirectory ? 'off' : query === wanted ? lookupState(directory) : 'loading';
  const people = directoryState === 'ready' ? directory.data : undefined;

  const rows = useMemo(
    () => (facet === 'city' ? cityRows(known, wanted) : hostRows(known, people ?? [], wanted)),
    [facet, known, people, wanted],
  );
  const status = open
    ? searchStatus(facet, {
        text: wanted,
        rows: rows.length,
        facets: lookupState(facets),
        directory: directoryState,
      })
    : null;
  const expanded = open && rows.length > 0;
  const activeIndex = expanded
    ? Math.max(
        0,
        rows.findIndex((row) => row.key === active),
      )
    : -1;

  const type = (next: string) => {
    setActive(null);
    setAdded('');
    onTextChange(next);
  };
  const clear = () => type('');
  // Escape, or a press outside, clears the text: left there, it would look like a saved value.
  useDismiss(box, text !== '', () => {
    // Clear and "Try again" go with the text: the focus they had goes to the field, not to the page.
    // preventScroll: a press on a pill must not scroll the field into view, or the pill moves from under the click.
    if (document.activeElement !== input.current && box.current?.contains(document.activeElement))
      input.current?.focus({ preventScroll: true });
    clear();
  });
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    // No related target: the phone keyboard's "Done", or another window. The list stays.
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) clear();
  };

  const pick = (name: string, click?: MouseEvent) => {
    clear();
    if (!includesIgnoringCase(picked, name)) setAdded(`${name} added`);
    onPick(name, click);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter and the arrows belong to the input method while it composes (Japanese, Chinese).
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (activeIndex >= 0) pick(rows[activeIndex].name);
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && expanded) {
      event.preventDefault();
      const next = (activeIndex + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
      flushSync(() => setActive(rows[next].key));
      // Keys only: a pointer that lights a row must never scroll the list under it.
      document.getElementById(optionId(next))?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
    }
  };

  // Another text starts at the top; an answer that adds rows leaves the scroll as it is.
  useLayoutEffect(() => {
    if (popup.current) popup.current.scrollTop = 0;
  }, [wanted]);

  // The dropdown is inside the modal's scroller, which would clip it: scroll until all of it shows, or the group reaches
  // the top. Again when it grows, and when the phone keyboard takes its part of the screen.
  useLayoutEffect(() => {
    const [field, list, view] = [box.current, popup.current, scroller.current];
    if (!open || !field || !list || !view) return;
    const viewport = window.visualViewport;
    let height = 0;
    const reveal = () => {
      const edges = view.getBoundingClientRect();
      const visibleBottom = Math.min(edges.bottom, viewport ? viewport.offsetTop + viewport.height : Infinity);
      // From the field, not the list's own rect: the list is still moving in.
      const listBottom = field.getBoundingClientRect().bottom + list.offsetTop - field.offsetHeight + list.offsetHeight;
      const group = field.closest('[role="group"]') ?? field;
      const delta = Math.min(
        listBottom + REVEAL_GAP - visibleBottom,
        group.getBoundingClientRect().top - REVEAL_GAP - edges.top,
      );
      if (delta > 0) view.scrollBy({ top: delta, behavior: 'instant' });
    };
    const onResize = () => {
      const next = list.offsetHeight;
      if (next > height) reveal();
      height = next;
    };
    onResize();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onResize);
    observer?.observe(list);
    viewport?.addEventListener('resize', reveal);
    return () => {
      observer?.disconnect();
      viewport?.removeEventListener('resize', reveal);
    };
  }, [open, scroller]);

  const retry = status?.retry;

  return (
    <>
      <div ref={box} className={v.box} onBlur={onBlur}>
        <Input
          ref={input}
          id={id}
          className={clsx(full && s.full)}
          startIcon={<SearchIcon className={s.icon} width={16} height={16} aria-hidden />}
          endIcon={
            text !== '' && (
              <button
                type="button"
                className={s.clear}
                aria-label="Clear search"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  clear();
                  input.current?.focus();
                }}
              >
                <CloseIcon width={16} height={16} aria-hidden />
              </button>
            )
          }
          role="combobox"
          aria-label={copy.placeholder}
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-activedescendant={expanded ? optionId(activeIndex) : undefined}
          aria-describedby={full ? capId : undefined}
          autoComplete="off"
          // The first focus here gives the modal its phone padding (CalendarModal.tsx, .searched).
          data-facet-search={facet}
          placeholder={copy.placeholder}
          // Not `disabled`, which would drop the focus after the pick that fills the list.
          readOnly={full}
          value={text}
          onChange={(event) => type(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <div
          ref={popup}
          className={clsx(v.list, h.list, retry && s.listFailed)}
          hidden={!open}
          // Chrome puts a box that scrolls in the Tab order.
          tabIndex={-1}
          // A press on a row, the padding or the scrollbar keeps the focus in the input.
          onMouseDown={(event) => event.preventDefault()}
        >
          <ul
            id={listId}
            className={s.rows}
            role="listbox"
            aria-label={copy.list}
            aria-multiselectable
            hidden={!expanded}
          >
            {expanded &&
              rows.map((row, index) => {
                const on = includesIgnoringCase(picked, row.name);
                return (
                  <li
                    key={row.key}
                    id={optionId(index)}
                    // Without it globals.scss gives the row a 140px scroll margin, and Up scrolls too early.
                    data-exclude-from-url
                    role="option"
                    aria-selected={on}
                    className={clsx(
                      v.option,
                      h.option,
                      row.picture && s.hostRow,
                      index === activeIndex && v.optionActive,
                    )}
                    data-active={index === activeIndex || undefined}
                    // A real move only: a key that scrolls a row under a resting pointer must keep its own row lit.
                    onMouseMove={() => setActive(row.key)}
                    onClick={(event) => pick(row.name, event)}
                  >
                    {row.picture ? (
                      <>
                        <img
                          className={clsx(h.picture, row.picture.round && h.pictureMember)}
                          src={row.picture.src}
                          alt=""
                          width={24}
                          height={24}
                        />
                        <span className={clsx(h.text, s.main)}>
                          <span className={h.name}>{row.name}</span> <span className={h.secondary}>{row.detail}</span>
                        </span>
                      </>
                    ) : (
                      <>
                        <span className={clsx(h.name, s.main)}>{row.name}</span>{' '}
                        <span className={clsx(h.secondary, s.count)}>{row.detail}</span>
                      </>
                    )}
                    {on && <CheckIcon className={s.check} width={16} height={16} aria-hidden />}
                  </li>
                );
              })}
          </ul>
          <div className={clsx(status && s.status, retry && s.statusFailed)}>
            <div role="status">
              {status?.line}
              {status?.hint && <span className={s.hint}>{status.hint}</span>}
            </div>
            {retry && (
              <button
                type="button"
                className={s.retry}
                onClick={(event) => {
                  // The button goes while the lookup runs; a keyboard's focus must not go with it.
                  if (document.activeElement === event.currentTarget) input.current?.focus();
                  if (retry.facets) void facets.refetch();
                  if (retry.directory) void directory.refetch();
                }}
              >
                Try again
              </button>
            )}
          </div>
        </div>
        <span role="status" className={h.srOnly}>
          {added}
        </span>
      </div>
      {full && (
        <span id={capId} role="status" className={m.helperText}>
          A calendar can have up to {CALENDAR_VALUES_MAX} {copy.plural}. Remove {excess === 1 ? 'one' : excess} to add
          another.
        </span>
      )}
    </>
  );
}
