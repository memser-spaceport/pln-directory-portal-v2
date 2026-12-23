'use client';

import clsx from 'clsx';
import { type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useEventCalendarsAnalytics, filterCounts } from '@/analytics/event-calendars.analytics';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/form/Input';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/core/ConfirmDialog';
import { toast } from '@/components/core/ToastContainer';
import { CloseIcon } from '@/components/icons';
import m from '@/components/page/deals/SubmitDealModal/SubmitDealModal.module.scss';
import { CalendarFacetSearch } from '@/components/page/events/calendars/CalendarFacetSearch/CalendarFacetSearch';
import { facetOptions } from '@/services/events/all-events.filters';
import type { AllEventsItem } from '@/services/events/all-events.types';
import {
  CALENDAR_VALUES_MAX,
  includesIgnoringCase,
  type SearchFacet,
  uniqueIgnoringCase,
} from '@/services/events/calendar-facet-search';
import { useCalendarModalStore, type CalendarModalState } from '@/services/events/calendar-modal.store';
import {
  calendarsNotify,
  calendarTexts,
  calendarUpcoming,
  FOCUS_DESCRIPTIONS,
  hasAnyFilter,
  MODAL_PICK_LINE,
  sameFilters,
  VISIBILITY_OPTIONS,
} from '@/services/events/calendars';
import { CalendarApiError } from '@/services/events/calendars.service';
import type {
  CalendarFilters,
  CalendarVisibility,
  EventCalendar,
  UpdateEventCalendarBody,
} from '@/services/events/calendars.types';
import { FOCUS_AREA_CODES, FOCUS_AREA_COLORS, focusAreaName } from '@/services/events/focus-areas';
import {
  useCreateEventCalendar,
  useDeleteEventCalendar,
  useMyEventCalendars,
  useUpdateEventCalendar,
} from '@/services/events/hooks/useEventCalendars';

import { useCalendarNotifications, useSubscribedToastNotice } from '../CalendarNotificationsContext';
import { toastSubscribed } from '../SubscribedToast';
import { launchSubscribeMotion, pressBox, showInYourCalendars } from '../subscribeMotion/subscribeMotion';
import s from './CalendarModal.module.scss';

/** How many hosts show before "All N hosts" (the prototype's six busiest). */
const HOSTS_SHOWN = 6;
/**
 * A double tap on a search row also presses what lies under it, because the first tap closes the list. A click this
 * soon (ms) and this close (px) to a click that picked a row is that second tap. Not `event.detail`: iOS may send 1
 * for both.
 */
const DOUBLE_TAP_MS = 500;
const DOUBLE_TAP_PX = 24;

/** What the API said, when it says something a person can act on (a 400's one line); else our own line. */
function errorLine(error: unknown, fallback: string) {
  return error instanceof CalendarApiError && error.status === 400 && error.apiMessage ? error.apiMessage : fallback;
}

/**
 * Create or edit a calendar (LAB-3666), the prototype's CreateCalendarModal (events-page-redesign, 2026-12-14) on the
 * gantry modal shell (Modal + SubmitDealModal.module.scss, as EmbedModal): a name, an optional description, focus area,
 * city and host pills (topics only when it opens with some), who can see it, and a live count of the live and upcoming
 * events it matches, counted by All Events' own filter. Cities and hosts also have a search (LAB-3713) for any that has
 * had an event, and any member or team. Editing adds "Delete calendar", behind a confirm dialog.
 */
export function CalendarModal({
  state,
  items,
  todayIso,
  onClose,
  onDeleted,
}: {
  state: CalendarModalState;
  /** The live and upcoming events: the count, and the city and host pills, come from these. */
  items: AllEventsItem[];
  todayIso: string;
  onClose: () => void;
  /** After a delete, for a page that showed the calendar (LAB-3667). */
  onDeleted?: (uid: string) => void;
}) {
  const editing = state.mode === 'edit' ? state.calendar : null;
  const initial = editing ? editing.filters : state.mode === 'create' ? state.initial : null;
  const start = {
    name: editing?.name ?? '',
    description: editing?.description ?? '',
    filters: initial as CalendarFilters,
    visibility: editing?.visibility ?? ('PRIVATE' as CalendarVisibility),
  };
  const [name, setName] = useState(start.name);
  const [description, setDescription] = useState(start.description);
  const [filters, setFilters] = useState<CalendarFilters>(start.filters);
  const [visibility, setVisibility] = useState<CalendarVisibility>(start.visibility);
  // Hosts already picked stay visible even when they aren't among the busiest.
  const [showAllHosts, setShowAllHosts] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  // Text in a search is never part of the calendar: only a pick is.
  const [search, setSearch] = useState<Record<SearchFacet, string>>({ city: '', host: '' });
  const searching = search.city !== '' || search.host !== '';
  /** Values picked from a search, newest first: they lead their pills, and stay listed once unpicked. */
  const [found, setFound] = useState<Record<SearchFacet, string[]>>({ city: [], host: [] });
  const [searched, setSearched] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  /** The click that last picked a search row: when and where. Set once per pick, never extended. */
  const lastPick = useRef<{ at: number; x: number; y: number } | null>(null);

  // A press on the backdrop clears a search's text before its click arrives, and the click would then close the modal.
  // So the press notes whether a search was open, and the one close that follows it is skipped: the next press closes.
  const pressedInSearch = useRef(false);
  useEffect(() => {
    const press = () => {
      pressedInSearch.current = searching;
    };
    document.addEventListener('mousedown', press, true);
    return () => document.removeEventListener('mousedown', press, true);
  }, [searching]);
  useEffect(() => {
    // It never outlives its press: after the click (after Modal's own, which is lower in the tree), and on any key,
    // seen on `window` before Modal's Escape handler on `document`.
    const forget = () => {
      pressedInSearch.current = false;
    };
    document.addEventListener('click', forget);
    window.addEventListener('keydown', forget, true);
    return () => {
      document.removeEventListener('click', forget);
      window.removeEventListener('keydown', forget, true);
    };
  }, []);
  const closeFromModal = () => {
    if (pressedInSearch.current) {
      pressedInSearch.current = false;
      return;
    }
    onClose();
  };

  const analytics = useEventCalendarsAnalytics();
  const create = useCreateEventCalendar();
  const update = useUpdateEventCalendar();
  const notifications = useCalendarNotifications();
  const texts = calendarTexts(notifications);
  const toastNotice = useSubscribedToastNotice();
  // Read from the list: the object the modal opened with can be from before the owner turned notices off (LAB-3751).
  const { data: mine } = useMyEventCalendars();
  const own = editing ? (mine?.created.find((c) => c.uid === editing.uid) ?? editing) : null;
  const modalLines = calendarsNotify(notifications) && own && !own.isFollowed ? [MODAL_PICK_LINE] : texts.modal;
  const pending = create.isPending || update.isPending;

  const allHosts = useMemo(() => facetOptions(items, 'host').map((o) => o.value), [items]);
  const allCities = useMemo(() => facetOptions(items, 'city').map((o) => o.value), [items]);
  // Search picks, the calendar's own values (listed once unpicked, too), then the busiest. A press moves no pill.
  const hostOptions = uniqueIgnoringCase([
    ...found.host,
    ...start.filters.host,
    ...(showAllHosts ? allHosts : allHosts.slice(0, HOSTS_SHOWN)),
  ]);
  const cityOptions = uniqueIgnoringCase([...found.city, ...start.filters.city, ...allCities]);
  const topicOptions = start.filters.topic;

  const toggle = (key: keyof CalendarFilters, value: string) => {
    setError(null);
    setFilters((f) => ({
      ...f,
      [key]: includesIgnoringCase(f[key], value)
        ? f[key].filter((v) => !includesIgnoringCase([v], value))
        : [...f[key], value],
    }));
  };
  const pickFound = (key: SearchFacet, value: string) => {
    if (includesIgnoringCase(filters[key], value)) return;
    toggle(key, value);
    setFound((f) => ({ ...f, [key]: uniqueIgnoringCase([value, ...f[key]]) }));
  };

  const ignoreSecondTap = (event: MouseEvent) => {
    const last = lastPick.current;
    if (!last || event.detail === 0) return;
    if (
      Date.now() - last.at < DOUBLE_TAP_MS &&
      Math.hypot(event.clientX - last.x, event.clientY - last.y) <= DOUBLE_TAP_PX
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const count = calendarUpcoming(items, filters, todayIso).count;
  const footerNote = !hasAnyFilter(filters)
    ? 'Pick at least one filter'
    : count === 0
      ? 'No upcoming events match yet'
      : `${count} upcoming ${count === 1 ? 'event matches' : 'events match'}`;
  const trimmed = { name: name.trim(), description: description.trim() };
  // Edit sends only what changed: the API refuses an empty change.
  const changes: UpdateEventCalendarBody = {};
  if (editing) {
    if (trimmed.name !== editing.name) changes.name = trimmed.name;
    if (trimmed.description !== (editing.description ?? '')) changes.description = trimmed.description || null;
    if (!sameFilters(filters, editing.filters)) changes.filters = filters;
    if (visibility !== editing.visibility) changes.visibility = visibility;
  }
  const ready =
    trimmed.name.length > 0 && hasAnyFilter(filters) && !pending && (!editing || Object.keys(changes).length > 0);

  const submit = (event: MouseEvent<HTMLElement>) => {
    if (!ready) return;
    // Read now: the button is gone by the time the API answers.
    const from = pressBox(event);
    setError(null);
    const onError = (e: unknown) => setError(errorLine(e, 'Could not save the calendar. Try again.'));
    if (editing) {
      update.mutate(
        { uid: editing.uid, body: changes },
        {
          onSuccess: (saved) => {
            analytics.onCalendarEdited({ visibility: saved.visibility, ...filterCounts(saved.filters) });
            toast.success(
              <>
                Saved <strong>{saved.name}</strong>.
              </>,
            );
            onClose();
          },
          onError,
        },
      );
      return;
    }
    create.mutate(
      { name: trimmed.name, description: trimmed.description || null, filters, visibility },
      {
        onSuccess: (made) => {
          analytics.onCalendarCreated({
            source: state.mode === 'create' ? state.source : 'card',
            visibility: made.visibility,
            ...filterCounts(made.filters),
          });
          const target = { type: 'EVENT_CALENDAR', value: made.uid } as const;
          toastSubscribed({ name: made.name, notice: toastNotice, onShow: showInYourCalendars(target) });
          onClose();
          launchSubscribeMotion({ from, target, label: made.name, filters: made.filters });
        },
        onError,
      },
    );
  };

  const pills = (
    key: keyof CalendarFilters,
    values: string[],
    label: (v: string) => string,
    dot?: (v: string) => string,
  ) => (
    <div className={s.pills}>
      {values.map((v) => {
        const on = includesIgnoringCase(filters[key], v);
        // The API refuses a longer list; the line under the search says so.
        const blocked =
          !on && (key === 'city' || key === 'host') && uniqueIgnoringCase(filters[key]).length >= CALENDAR_VALUES_MAX;
        return (
          <button
            key={v}
            type="button"
            aria-pressed={on}
            aria-disabled={blocked || undefined}
            className={clsx(s.pill, on && s.pillOn, blocked && s.pillBlocked)}
            onClick={() => {
              if (!blocked) toggle(key, v);
            }}
          >
            {dot && <span className={s.dot} style={{ background: dot(v) }} aria-hidden />}
            {label(v)}
          </button>
        );
      })}
    </div>
  );
  /** Cities and Hosts: the label, the search, then the pills, or what to do without any. */
  const searchGroup = (key: SearchFacet, label: string, values: string[], empty: string) => (
    <>
      <label htmlFor={`calendar-${key}-search`} className={m.fieldLabel}>
        {label}
      </label>
      <CalendarFacetSearch
        facet={key}
        id={`calendar-${key}-search`}
        items={items}
        picked={filters[key]}
        text={search[key]}
        onTextChange={(text) => setSearch((current) => ({ ...current, [key]: text }))}
        onPick={(name, click) => {
          // Detail 0 is a key or a script, not a finger.
          if (click && click.detail > 0) lastPick.current = { at: Date.now(), x: click.clientX, y: click.clientY };
          pickFound(key, name);
        }}
        scroller={scroller}
      />
      <div className={s.underSearch}>
        {values.length > 0 ? pills(key, values, (v) => v) : <p className={clsx(m.helperText, s.empty)}>{empty}</p>}
      </div>
    </>
  );

  return (
    <>
      <Modal
        isOpen
        onClose={closeFromModal}
        ariaLabelledBy="calendar-modal-title"
        lockScroll
        inertBackground
        // The confirm dialog takes Escape while it is open, and a search with text clears on it; the modal's own handler
        // would run first.
        closeOnEscape={!confirming && !searching}
      >
        <div className={clsx(m.root, s.root)} data-testid="calendar-modal">
          <div className={m.header}>
            <div className={m.headerText}>
              <h2 id="calendar-modal-title" className={m.title}>
                {editing ? 'Edit calendar' : 'Create a calendar'}
              </h2>
              {modalLines.map((line) => (
                <p key={line} className={m.subtitle}>
                  {line}
                </p>
              ))}
            </div>
            <button type="button" className={m.closeButton} onClick={onClose} aria-label="Close">
              <CloseIcon width={20} height={20} color="#0a0c11" />
            </button>
          </div>

          <div
            ref={scroller}
            className={clsx(m.content, s.content, searched && s.searched)}
            onClickCapture={ignoreSecondTap}
            onFocus={(event) => {
              if ((event.target as HTMLElement).dataset.facetSearch) setSearched(true);
            }}
          >
            <div className={m.fieldGroup}>
              <label htmlFor="calendar-name" className={m.fieldLabel}>
                Name<span className={m.required}>*</span>
              </label>
              <Input
                id="calendar-name"
                value={name}
                maxLength={80}
                onChange={(e) => {
                  setError(null);
                  setName(e.target.value);
                }}
                placeholder="E.g. Neurotech in Berlin"
                autoFocus
              />
            </div>

            <div className={m.fieldGroup}>
              <label htmlFor="calendar-description" className={m.fieldLabel}>
                Description<span className={s.optional}> (Optional)</span>
              </label>
              <Input
                as="textarea"
                id="calendar-description"
                rows={3}
                maxLength={500}
                value={description}
                onChange={(e) => {
                  setError(null);
                  setDescription(e.target.value);
                }}
                placeholder="What it covers, so people who open it know what they’re looking at"
              />
            </div>

            <div className={m.fieldGroup} role="group" aria-label="Focus areas">
              <span className={m.fieldLabel}>Focus areas</span>
              {pills('focus', FOCUS_AREA_CODES, focusAreaName, (code) => FOCUS_AREA_COLORS[code])}
              {filters.focus.length === 1 && (
                <span className={m.helperText}>{FOCUS_DESCRIPTIONS[filters.focus[0].toUpperCase()]}</span>
              )}
            </div>

            <div className={m.fieldGroup} role="group" aria-label="Cities">
              {searchGroup(
                'city',
                'Cities',
                cityOptions,
                'No cities with upcoming events yet. Search for any city that has had one.',
              )}
            </div>

            <div className={m.fieldGroup} role="group" aria-label="Hosts">
              {searchGroup(
                'host',
                'Hosts',
                hostOptions,
                'No hosts with upcoming events yet. Search for a past host, or any member or team.',
              )}
              {!showAllHosts && !allHosts.every((host) => includesIgnoringCase(hostOptions, host)) && (
                <button type="button" className={s.more} onClick={() => setShowAllHosts(true)}>
                  All {allHosts.length} hosts
                </button>
              )}
            </div>

            {topicOptions.length > 0 && (
              <div className={m.fieldGroup} role="group" aria-label="Topics">
                <span className={m.fieldLabel}>Topics</span>
                {pills('topic', topicOptions, (t) => `#${t}`)}
              </div>
            )}

            <div className={m.fieldGroup} role="radiogroup" aria-label="Who can see it">
              <span className={m.fieldLabel}>Who can see it</span>
              <div className={s.visibility}>
                {VISIBILITY_OPTIONS.map((o) => (
                  <label key={o.value} className={clsx(s.option, visibility === o.value && s.optionOn)}>
                    <input
                      type="radio"
                      name="calendar-visibility"
                      value={o.value}
                      checked={visibility === o.value}
                      onChange={() => {
                        setError(null);
                        setVisibility(o.value);
                      }}
                      className={s.radio}
                    />
                    <span className={s.optionText}>
                      <span className={s.optionLabel}>{o.label}</span>
                      <span className={s.optionHint}>{o.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {error && (
              <p className={s.error} role="alert">
                {error}
              </p>
            )}
          </div>

          <div className={clsx(m.footer, s.footer)}>
            <span className={m.footerNote} aria-live="polite">
              {footerNote}
            </span>
            <div className={clsx(m.footerActions, s.footerActions)}>
              {editing && (
                <button
                  type="button"
                  className={s.delete}
                  disabled={pending}
                  onClick={() => {
                    setError(null);
                    setConfirming(true);
                  }}
                >
                  Delete calendar
                </button>
              )}
              <Button style="border" variant="neutral" size="s" onClick={onClose}>
                Cancel
              </Button>
              <Button style="fill" variant="primary" size="s" disabled={!ready} onClick={submit}>
                {editing ? 'Save changes' : 'Create calendar'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
      {editing && confirming && (
        <DeleteCalendarConfirm
          calendar={editing}
          onClose={() => setConfirming(false)}
          onDeleted={(uid) => {
            onClose();
            onDeleted?.(uid);
          }}
          onError={setError}
        />
      )}
    </>
  );
}

/**
 * "Delete <name>?" for a calendar: from the calendar modal's "Delete calendar" (LAB-3666) and a calendar page's Delete
 * (LAB-3667). Deleted, it records the delete, toasts "Deleted <name>." and closes, then `onDeleted`. Failed, it closes
 * and hands the line to `onError` (the modal shows it in place), else toasts it. Cancel, ✕ and Escape do nothing while
 * the delete is in flight.
 *
 * On <body>, not in the page: a modal's inertBackground makes every other child of <body> inert when it opens, so a
 * confirm rendered in place could not be clicked or focused. Mounted after that, it stays live.
 */
export function DeleteCalendarConfirm({
  calendar,
  onClose,
  onDeleted,
  onError,
}: {
  calendar: EventCalendar;
  onClose: () => void;
  onDeleted?: (uid: string) => void;
  onError?: (line: string) => void;
}) {
  const analytics = useEventCalendarsAnalytics();
  const remove = useDeleteEventCalendar();
  // Not while the delete is in flight: the mutation's callbacks (toast, analytics, `onDeleted`, the error line) run
  // only while this observer is mounted, so a confirm closed mid-delete would drop them all.
  const close = () => {
    if (!remove.isPending) onClose();
  };
  const confirm = () =>
    remove.mutate(calendar.uid, {
      onSuccess: () => {
        analytics.onCalendarDeleted();
        toast.success(
          <>
            Deleted <strong>{calendar.name}</strong>.
          </>,
        );
        onClose();
        onDeleted?.(calendar.uid);
      },
      onError: (e) => {
        onClose();
        const line = errorLine(e, 'Could not delete the calendar. Try again.');
        if (onError) onError(line);
        else toast.error(line);
      },
    });
  return createPortal(
    <ConfirmDialog
      isOpen
      title={`Delete ${calendar.name}?`}
      desc="People who subscribe to it lose it from their calendars."
      confirmTitle="Delete"
      disabled={remove.isPending}
      onClose={close}
      onConfirm={confirm}
    />,
    document.body,
  );
}

/**
 * The calendar modal for a page (LAB-3666): mount it once; `useCalendarModalStore().openCreate` / `openEdit` open it.
 * Keyed on each opening, so a new opening starts from its own values.
 */
export function CalendarModalHost({
  items,
  todayIso,
  onDeleted,
}: {
  items: AllEventsItem[];
  todayIso: string;
  onDeleted?: (uid: string) => void;
}) {
  const modal = useCalendarModalStore((state) => state.modal);
  const close = useCalendarModalStore((state) => state.close);
  const [opening, setOpening] = useState({ modal, n: 0 });
  if (opening.modal !== modal) setOpening({ modal, n: opening.n + 1 });
  if (!modal) return null;
  return (
    <CalendarModal
      key={opening.n}
      state={modal}
      items={items}
      todayIso={todayIso}
      onClose={close}
      onDeleted={onDeleted}
    />
  );
}
