'use client';

import clsx from 'clsx';
import { useState, type ReactNode } from 'react';

import { CloseIcon } from '@/components/core/UpdatesPanel/IrlGatheringModal/icons';
import m from '@/components/core/UpdatesPanel/IrlGatheringModal/IrlGatheringModal.module.scss';
import home from '@/components/page/home/HomeV2/HomeV2.module.scss';
import owner from '@/components/page/member-details/MemberEventsSection/OwnerControls.module.scss';
import { eventRangeText } from '@/services/events/event-labels/eventRangeText';
import { eventTile } from '@/services/events/event-labels/eventTile';

import { pickerRows } from './attendance';
import type { MockEvent } from './mocks';
import s from './Lab3488.module.scss';

/** The city of a "City, Country" location. */
const cityOf = (location: string) => location.split(',')[0].trim();

/**
 * COPY-SIMPLIFY of production's `AddEventPicker`
 * (components/page/member-details/MemberEventsSection/AddEventPicker.tsx): same gathering-modal chrome, search field,
 * Home event rows and status lines. Dropped: `useUpcomingEvents` (mock list instead). Added: a `title` (the team
 * says "Add an event Kestrel Labs is going to"), the empty text per surface, and an optional `footer` slot, used only
 * on the member's own profile for "Can't find your event? Submit event" (LAB-3512, own profile). The team profile
 * has its own Submit event button, so its picker gets no second door (lesson 29). The modal itself is the host's.
 */
export function EventPicker({
  title,
  events,
  excludeUids,
  allAddedText,
  footer,
  onClose,
  onPick,
}: {
  title: string;
  events: MockEvent[];
  excludeUids: ReadonlySet<string>;
  /** Production: "You're already going to every upcoming event we know of." */
  allAddedText: string;
  footer?: ReactNode;
  onClose: () => void;
  onPick: (event: MockEvent) => void;
}) {
  const [query, setQuery] = useState('');
  const addable = pickerRows(events, excludeUids, '');
  const rows = pickerRows(events, excludeUids, query);

  let status: string | null = null;
  if (addable.length === 0) status = allAddedText;
  else if (rows.length === 0) status = 'No upcoming events match that search.';

  return (
    <div className={m.modal}>
      <div className={m.header}>
        <div className={m.headerContent}>
          <div className={m.iconWrapper} aria-hidden>
            <img src="/images/irl/defaultCity.svg" alt="" width={40} height={40} />
          </div>
          <div className={m.headerText}>
            <h2 className={m.title}>{title}</h2>
          </div>
        </div>
        <button className={m.closeButton} onClick={onClose} aria-label="Close" type="button">
          <CloseIcon />
        </button>
      </div>
      <div className={owner.searchWrap}>
        <input
          className={owner.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by event or city"
          aria-label="Search upcoming events"
        />
      </div>
      <ul className={clsx(home.roleList, owner.pickList)} aria-label="Upcoming events">
        {rows.map((event) => {
          const range = eventRangeText(event);
          const tile = eventTile(event.startDate, event.timezone);
          return (
            <li key={event.uid} className={clsx(home.roleRow, home.jobRow, home.eventRow, owner.pickRow)}>
              <span className={home.dateTile} aria-hidden>
                <span className={home.dateMonth}>{tile.month}</span>
                <span className={home.dateDay}>{tile.day}</span>
              </span>
              <span className={home.jobText}>
                <button
                  type="button"
                  className={clsx(home.roleTitle, home.jobTitle, home.eventLink, home.eventPress)}
                  onClick={() => onPick(event)}
                >
                  {event.name}
                </button>
                <span className={home.roleLocation}>{[range, cityOf(event.location)].filter(Boolean).join(' · ')}</span>
              </span>
            </li>
          );
        })}
        {status && <li className={owner.noResults}>{status}</li>}
      </ul>
      {footer && <div className={s.pickerFooter}>{footer}</div>}
    </div>
  );
}
