import { CityArt } from '@/components/page/events/EventCover/CityArt';
import { cityCode } from '@/components/page/events/all-events/CityHeader';

import s from './CityTile.module.scss';

/**
 * A city's tile on the Calendars page (LAB-3667): the prototype's CityTile in its `gradient` style, which is the city
 * header's art, seeded the same way, so a city looks the same in both places. The code scales with the tile.
 */
export function CityTile({ city, size, className }: { city: string; size: number; className?: string }) {
  return (
    <CityArt seed={city.toLowerCase()} className={className}>
      <span className={s.code} style={{ fontSize: Math.round(size * 0.29) }}>
        {cityCode(city)}
      </span>
    </CityArt>
  );
}
