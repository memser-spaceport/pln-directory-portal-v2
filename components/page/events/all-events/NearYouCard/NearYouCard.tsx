import clsx from 'clsx';
import Link from 'next/link';

import tile from '@/components/page/events/EventCards/EventCards.module.scss';
import { prefetchIntent } from '@/components/page/events/prefetchIntent';
import { eventTile } from '@/services/events/event-labels/eventTile';
import type { AllEventsItem } from '@/services/events/all-events.types';

import { placeText } from '../EventCard';
import type { LocationDialogFrom } from '../LocationDialog';
import s from './NearYouCard.module.scss';

/**
 * The compact "Near you" card under the side calendar (LAB-3540 section 0.1), on List's Live & upcoming tab with no
 * city picked. It replaces the Near you tiles and the "Browse by city" tiles above the list.
 * - With events in the member's profile city: "Near you in {city}", one row for each event (the team profile's date
 *   tile, the name, the place under it), and "All {city} events", which picks that city.
 * - A city with no upcoming event: "Nothing coming up in {city} yet." and "Change location".
 * - No location on the profile: "See events near you" and "Add location", a link to the member's profile (section 0.1).
 * "Change" and "Change location" open the location dialog (LAB-3394), which saves the profile's own Location field.
 */
export function NearYouCard({
  city,
  events,
  onOpen,
  onPrepare,
  onSeeAll,
  onLocation,
  profileHref,
}: {
  /** The member's profile city as the events name it; null when the profile has no location. */
  city: string | null;
  events: AllEventsItem[];
  onOpen: (uid: string) => void;
  onPrepare: (uid: string) => void;
  onSeeAll: (city: string) => void;
  onLocation: (from: LocationDialogFrom) => void;
  /** The member's profile, where "Add location" leads. */
  profileHref: string;
}) {
  if (!city) {
    return (
      <section className={s.card} aria-label="Events near you">
        <h2 className={s.title}>See events near you</h2>
        <p className={s.empty}>Add your location to your profile and we&apos;ll show what&apos;s coming up nearby.</p>
        <Link href={profileHref} className={s.link}>
          Add location
        </Link>
      </section>
    );
  }
  return (
    <section className={s.card} aria-labelledby="near-title">
      <div className={s.head}>
        <h2 id="near-title" className={s.title}>
          Near you in {city}
        </h2>
        {events.length > 0 && (
          <button
            type="button"
            className={s.change}
            onClick={() => onLocation('change')}
            aria-label="Change your location"
          >
            Change
          </button>
        )}
      </div>
      {events.length ? (
        <ul className={s.rows}>
          {events.map((item) => {
            const date = eventTile(item.startDate, item.timezone);
            const place = placeText(item);
            return (
              <li key={item.uid}>
                <button
                  type="button"
                  data-event-uid={item.uid}
                  className={s.row}
                  onClick={() => onOpen(item.uid)}
                  {...prefetchIntent(() => onPrepare(item.uid))}
                >
                  <span className={clsx(tile.dateTile, s.dateTile)} aria-hidden>
                    <span className={tile.dateMonth}>{date.month}</span>
                    <span className={tile.dateDay}>{date.day}</span>
                  </span>
                  <span className={s.text}>
                    <span className={s.name}>{item.name}</span>
                    {place && <span className={s.meta}>{place}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={s.empty}>Nothing coming up in {city} yet.</p>
      )}
      {events.length > 0 ? (
        <button type="button" className={s.link} onClick={() => onSeeAll(city)}>
          All {city} events
        </button>
      ) : (
        <button type="button" className={s.link} onClick={() => onLocation('no-events')}>
          Change location
        </button>
      )}
    </section>
  );
}
