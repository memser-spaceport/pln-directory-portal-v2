import clsx from 'clsx';
import Link from 'next/link';
import { useId } from 'react';

import type { AllEventsItem } from '@/services/events/all-events.types';

import type { LocationDialogFrom } from '../LocationDialog';
import { PinGlyph, SideEventRow } from '../SideCards/SideCards';
import side from '../SideCards/SideCards.module.scss';
import s from './NearYouCard.module.scss';

/**
 * The compact "Near you" card under the side calendar (LAB-3540 section 0.1), on List's Live & upcoming tab with no
 * city picked. It replaces the Near you tiles and the "Browse by city" tiles above the list.
 * - With events in the member's profile city: "Near you in {city}" led by a pin (LAB-3576), one row for each event (the team profile's date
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
  inTile = false,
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
  /** Below 1200px: the content of the Near you tile (LAB-3823), with "Change" at its foot. */
  inTile?: boolean;
}) {
  // The card renders twice (side column, and in a tile above the list below 1200px): ids must differ.
  const titleId = useId();
  if (!city) {
    const ask = (
      <>
        <p className={s.empty}>Add your location to your profile and we&apos;ll show what&apos;s coming up nearby.</p>
        <Link href={profileHref} className={s.link}>
          Add location
        </Link>
      </>
    );
    if (inTile) return ask;
    return (
      <section className={s.card} aria-label="Events near you" data-side-card>
        <h2 className={s.title}>See events near you</h2>
        {ask}
      </section>
    );
  }
  const change = events.length > 0 && (
    <button type="button" className={s.change} onClick={() => onLocation('change')} aria-label="Change your location">
      Change
    </button>
  );
  const list = events.length ? (
    <ul className={s.rows}>
      {events.map((item) => (
        <li key={item.uid}>
          <SideEventRow item={item} onOpen={() => onOpen(item.uid)} onPrepare={() => onPrepare(item.uid)} />
        </li>
      ))}
    </ul>
  ) : (
    <p className={s.empty}>Nothing coming up in {city} yet.</p>
  );
  const link =
    events.length > 0 ? (
      <button type="button" className={s.link} onClick={() => onSeeAll(city)}>
        All {city} events
      </button>
    ) : (
      <button type="button" className={s.link} onClick={() => onLocation('no-events')}>
        Change location
      </button>
    );
  if (inTile) {
    return (
      <>
        {list}
        <div className={s.head}>
          {link}
          {change}
        </div>
      </>
    );
  }
  return (
    <section className={s.card} aria-labelledby={titleId} data-side-card>
      <div className={s.head}>
        <h2 id={titleId} className={clsx(s.title, side.titleIcon)}>
          <PinGlyph />
          Near you in {city}
        </h2>
        {change}
      </div>
      {list}
      {link}
    </section>
  );
}
