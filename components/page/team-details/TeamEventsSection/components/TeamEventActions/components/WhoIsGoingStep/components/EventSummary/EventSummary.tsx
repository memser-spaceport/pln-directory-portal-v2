import clsx from 'clsx';

import type { UpcomingEvent } from '@/services/events/hooks/useUpcomingEvents';
import { cityOf } from '@/services/events/event-labels/cityOf';
import { eventTile } from '@/services/events/event-labels/eventTile';
import { eventRangeText } from '@/services/events/event-labels/eventRangeText';
import home from '@/components/page/home/HomeV2/HomeV2.module.scss';

import s from './EventSummary.module.scss';

interface Props {
  event: UpcomingEvent;
}

export function EventSummary(props: Props) {
  const { event } = props;

  const tile = eventTile(event.startDate, event.timezone);
  const details = [eventRangeText(event), cityOf(event.location)].filter(Boolean).join(' · ');

  return (
    <div className={clsx(home.roleRow, home.jobRow, home.eventRow, s.eventSummary)}>
      <span className={home.dateTile} aria-hidden>
        <span className={home.dateMonth}>{tile.month}</span>
        <span className={home.dateDay}>{tile.day}</span>
      </span>
      <span className={home.jobText}>
        <span className={clsx(home.roleTitle, home.jobTitle)}>{event.name}</span>
        <span className={home.roleLocation} title={details}>
          {details}
        </span>
      </span>
    </div>
  );
}
