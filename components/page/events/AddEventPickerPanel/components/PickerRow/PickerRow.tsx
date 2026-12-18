import clsx from 'clsx';

import type { UpcomingEvent } from '@/services/events/hooks/useUpcomingEvents';
import { cityOf } from '@/services/events/event-labels/cityOf';
import { eventTile } from '@/services/events/event-labels/eventTile';
import { eventRangeText } from '@/services/events/event-labels/eventRangeText';
import home from '@/components/page/home/HomeV2/HomeV2.module.scss';

import s from './PickerRow.module.scss';

interface Props {
  event: UpcomingEvent;
  onPick: (eventUid: string, event: UpcomingEvent) => void;
}

export function PickerRow(props: Props) {
  const { event, onPick } = props;

  const tile = eventTile(event.startDate, event.timezone);
  const details = [eventRangeText(event), cityOf(event.location)].filter(Boolean).join(' · ');

  return (
    <li className={clsx(home.roleRow, home.jobRow, home.eventRow, s.pickRow)}>
      <span className={home.dateTile} aria-hidden>
        <span className={home.dateMonth}>{tile.month}</span>
        <span className={home.dateDay}>{tile.day}</span>
      </span>
      <span className={home.jobText}>
        <button
          type="button"
          className={clsx(home.roleTitle, home.jobTitle, home.eventLink, home.eventPress)}
          onClick={() => onPick(event.uid, event)}
        >
          {event.name}
        </button>
        <span className={home.roleLocation} title={details}>
          {details}
        </span>
      </span>
    </li>
  );
}
