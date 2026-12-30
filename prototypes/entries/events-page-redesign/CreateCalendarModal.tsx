'use client';

/**
 * Create a calendar (2026-12-14 standup). A calendar is a named set of filters: Anuj, on Lucas's mock,
 * "you have a name and then describe it … the description is important". Built on the gantry standard
 * modal shell (Modal + SubmitDealModal.module.scss), the same shell as EmbedModal.
 *
 *  - Filters open prefilled from the view you were looking at ("Save as calendar"), or empty from
 *    the Calendars page. Focus areas, cities and hosts are pill toggles; topics already picked show as
 *    removable pills (the rail is where you search topics).
 *  - Visibility: Private (default), Members, Anyone with the link. Anuj: "maybe for now, it's just
 *    private by default"; members-only and a private link are Lucas's other two options.
 *  - An admin's calendar is curated: listed for everyone on the Calendars page, so its description is
 *    required and it has no visibility choice.
 *  - No hand-picked events (rejected at the standup).
 *  - `editing` (2026-12-29): the same form on a calendar you made, production's CalendarModal: Save changes
 *    waits for a change, and Delete calendar sits in the footer, behind a confirm the page draws.
 */

import clsx from 'clsx';
import { useState } from 'react';

import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/form/Input';
import { CloseIcon } from '@/components/icons';
import m from '@/components/page/deals/SubmitDealModal/SubmitDealModal.module.scss';

import {
  ALL_HOSTS,
  FOCUS_DESCRIPTIONS,
  VISIBILITY_OPTIONS,
  hasAnyFilter,
  inCalendar,
  type Calendar,
  type CalendarFilters,
  type Visibility,
} from './calendars';
import { CAL_EVENTS, FOCUS_AREAS, FOCUS_COLORS, isUpcoming } from './mocks';
import s from './CreateCalendarModal.module.scss';

export interface CalendarDraft {
  name: string;
  description: string;
  filters: CalendarFilters;
  visibility: Visibility;
}

export function CreateCalendarModal({
  onClose,
  onCreate,
  initial,
  cities,
  todayIso,
  curated = false,
  editing,
  onDelete,
  confirming = false,
}: {
  onClose: () => void;
  onCreate: (draft: CalendarDraft) => void;
  initial: CalendarFilters;
  /** Cities with upcoming events, busiest first. */
  cities: string[];
  todayIso: string;
  /** An admin making a curated calendar. */
  curated?: boolean;
  editing?: Calendar;
  onDelete?: () => void;
  /** The delete confirm is open over this modal, so Escape is the confirm's. */
  confirming?: boolean;
}) {
  const [name, setName] = useState(editing?.name ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [filters, setFilters] = useState<CalendarFilters>(initial);
  const [visibility, setVisibility] = useState<Visibility>(editing?.visibility ?? 'private');
  // Hosts and cities it opened with stay listed, picked or not, so a press never moves a pill.
  const [showAllHosts, setShowAllHosts] = useState(false);
  const hostOptions = showAllHosts
    ? Array.from(new Set([...initial.host, ...ALL_HOSTS]))
    : Array.from(new Set([...initial.host, ...ALL_HOSTS.slice(0, 6)]));
  const cityOptions = Array.from(new Set([...initial.city, ...cities]));

  const toggle = (key: keyof CalendarFilters, value: string) =>
    setFilters((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));

  const count = CAL_EVENTS.filter((e) => isUpcoming(e, todayIso) && inCalendar(e, filters)).length;
  const same = (key: keyof CalendarFilters) =>
    filters[key].length === initial[key].length && filters[key].every((v) => initial[key].includes(v));
  const changed =
    !editing ||
    name.trim() !== editing.name ||
    description.trim() !== editing.description ||
    visibility !== editing.visibility ||
    !(['focus', 'city', 'host', 'topic'] as const).every(same);
  const ready =
    changed && name.trim().length > 0 && hasAnyFilter(filters) && (!curated || description.trim().length > 0);

  const pills = (key: keyof CalendarFilters, values: string[], dot?: (v: string) => string) => (
    <div className={s.pills}>
      {values.map((v) => {
        const on = filters[key].includes(v);
        return (
          <button
            key={v}
            type="button"
            aria-pressed={on}
            className={clsx(s.pill, on && s.pillOn)}
            onClick={() => toggle(key, v)}
          >
            {dot && <span className={s.dot} style={{ background: dot(v) }} aria-hidden />}
            {key === 'topic' ? `#${v}` : v}
          </button>
        );
      })}
    </div>
  );

  return (
    <Modal isOpen onClose={onClose} ariaLabelledBy="create-calendar-title" lockScroll closeOnEscape={!confirming}>
      <div className={clsx(m.root, s.root)}>
        <div className={m.header}>
          <div className={m.headerText}>
            <h2 id="create-calendar-title" className={m.title}>
              {editing ? 'Edit calendar' : curated ? 'New curated calendar' : 'Create a calendar'}
            </h2>
            <p className={m.subtitle}>
              {curated
                ? 'Listed for everyone on the Calendars page.'
                : 'Pick what it shows. You’ll get notified about its new events and changes.'}
            </p>
          </div>
          <button type="button" className={m.closeButton} onClick={onClose} aria-label="Close">
            <CloseIcon width={20} height={20} color="#0a0c11" />
          </button>
        </div>

        <div className={clsx(m.content, s.content)}>
          <div className={m.fieldGroup}>
            <label htmlFor="calendar-name" className={m.fieldLabel}>
              Name<span className={m.required}>*</span>
            </label>
            <Input
              id="calendar-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="E.g. Neurotech in Berlin"
              autoFocus
            />
          </div>

          <div className={m.fieldGroup}>
            <label htmlFor="calendar-description" className={m.fieldLabel}>
              Description
              {curated ? <span className={m.required}>*</span> : <span className={s.optional}> (Optional)</span>}
            </label>
            <Input
              as="textarea"
              id="calendar-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What it covers, so people who open it know what they’re looking at"
            />
          </div>

          <div className={m.fieldGroup}>
            <span className={m.fieldLabel}>Focus areas</span>
            {pills('focus', FOCUS_AREAS, (a) => FOCUS_COLORS[a])}
            {filters.focus.length === 1 && <span className={m.helperText}>{FOCUS_DESCRIPTIONS[filters.focus[0]]}</span>}
          </div>

          <div className={m.fieldGroup}>
            <span className={m.fieldLabel}>Cities</span>
            {pills('city', cityOptions)}
          </div>

          <div className={m.fieldGroup}>
            <span className={m.fieldLabel}>Hosts</span>
            {pills('host', hostOptions)}
            {!showAllHosts && ALL_HOSTS.length > hostOptions.length && (
              <button type="button" className={s.more} onClick={() => setShowAllHosts(true)}>
                All {ALL_HOSTS.length} hosts
              </button>
            )}
          </div>

          {initial.topic.length > 0 && (
            <div className={m.fieldGroup}>
              <span className={m.fieldLabel}>Topics</span>
              {pills('topic', initial.topic)}
            </div>
          )}

          {!curated && (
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
                      onChange={() => setVisibility(o.value)}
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
          )}
        </div>

        <div className={clsx(m.footer, s.footer)}>
          <span className={m.footerNote} aria-live="polite">
            {hasAnyFilter(filters)
              ? `${count} upcoming ${count === 1 ? 'event matches' : 'events match'}`
              : 'Pick at least one filter'}
          </span>
          <div className={clsx(m.footerActions, s.footerActions)}>
            {editing && (
              <button type="button" className={s.delete} onClick={onDelete}>
                Delete calendar
              </button>
            )}
            <Button style="border" variant="neutral" size="s" onClick={onClose}>
              Cancel
            </Button>
            <Button
              style="fill"
              variant="primary"
              size="s"
              disabled={!ready}
              onClick={() => onCreate({ name: name.trim(), description: description.trim(), filters, visibility })}
            >
              {editing ? 'Save changes' : curated ? 'Publish calendar' : 'Create calendar'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
