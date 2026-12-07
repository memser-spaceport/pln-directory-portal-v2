'use client';

import clsx from 'clsx';
import { useMemo, useState } from 'react';

import type { UpcomingEvent } from '@/services/events/hooks/useUpcomingEvents';
import { useUpcomingEvents } from '@/services/events/hooks/useUpcomingEvents';
import { CloseIcon } from '@/components/core/UpdatesPanel/IrlGatheringModal/icons';
import home from '@/components/page/home/HomeV2/HomeV2.module.scss';
import m from '@/components/core/UpdatesPanel/IrlGatheringModal/IrlGatheringModal.module.scss';

import { ADD_EVENT_PICKER_QUERY, DEFAULT_ALL_ADDED_TEXT, DEFAULT_PICKER_TITLE } from './constants';
import { pickerStatus } from './utils/pickerStatus';
import { matchingEvents } from './utils/matchingEvents';
import { PickerRow } from './components/PickerRow';
import s from './AddEventPickerPanel.module.scss';

export interface AddEventPickerPanelProps {
  excludeUids: ReadonlySet<string>;
  title?: string;
  /** Shown when every upcoming event is in `excludeUids`. */
  allAddedText?: string;
  onClose: () => void;
  onPick: (eventUid: string, event: UpcomingEvent) => void;
}

/**
 * The upcoming events list of "Add event" (LAB-3218), drawn in the gathering modal's chrome without the modal, so a
 * host can swap it for its next step in one dialog. Events in `excludeUids` are left out, so every row can be added.
 */
export function AddEventPickerPanel(props: AddEventPickerPanelProps) {
  const { excludeUids, title = DEFAULT_PICKER_TITLE, allAddedText = DEFAULT_ALL_ADDED_TEXT, onClose, onPick } = props;

  const [query, setQuery] = useState('');
  const { data, isLoading, isError } = useUpcomingEvents(ADD_EVENT_PICKER_QUERY);

  const addable = useMemo(
    () => (Array.isArray(data) ? data : []).filter((event) => !excludeUids.has(event.uid)),
    [data, excludeUids],
  );
  const rows = matchingEvents(addable, query);
  const status = pickerStatus({
    isLoading,
    isError,
    addableCount: addable.length,
    rowCount: rows.length,
    allAddedText,
  });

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
      <div className={s.searchWrap}>
        <input
          className={s.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by event or city"
          aria-label="Search upcoming events"
        />
      </div>
      <ul className={clsx(home.roleList, s.pickList)} aria-label="Upcoming events">
        {rows.map((event) => (
          <PickerRow key={event.uid} event={event} onPick={onPick} />
        ))}
        {status && <li className={s.noResults}>{status}</li>}
      </ul>
    </div>
  );
}
