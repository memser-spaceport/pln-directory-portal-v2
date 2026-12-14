'use client';

import { CityArt, cityCode } from '../events-shared/CityArt';
import { CITY_COORDS } from './EventsMap';
import { at } from './mocks';
import s from './CityTile.module.scss';

/**
 * The picture on a city card and the city header, in four styles to compare (2026-12-04, "let's try
 * some alternatives for cities"), switched from the review band (`?cityArt=`):
 *
 *   gradient: the event covers' gradient shapes with the city's code (the current one).
 *   map:      a map tile of the city (OpenStreetMap, as the Map view), with its code on a chip.
 *   date:     a calendar leaf with the city's next event date: the tile says when, not only where.
 *   mono:     no picture: the code in brand ink on a quiet tile, so the row reads as text.
 */
export type CityTileStyle = 'gradient' | 'map' | 'date' | 'mono';

export const CITY_TILE_STYLES: { value: CityTileStyle; label: string }[] = [
  { value: 'gradient', label: 'Gradient' },
  { value: 'map', label: 'Map' },
  { value: 'date', label: 'Next date' },
  { value: 'mono', label: 'Monogram' },
];

export const toCityTileStyle = (v: string | null): CityTileStyle =>
  CITY_TILE_STYLES.some((o) => o.value === v) ? (v as CityTileStyle) : 'gradient';

/** A z11 OpenStreetMap tile centred near the city (the Map view's tiles). */
function mapTile(city: string) {
  const coords = CITY_COORDS[city];
  if (!coords) return null;
  const [lat, lng] = coords;
  const z = 11;
  const n = 2 ** z;
  const r = (lat * Math.PI) / 180;
  const x = Math.floor(((lng + 180) / 360) * n);
  const y = Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n);
  return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
}

export function CityTile({
  city,
  size,
  variant,
  nextDate,
  className,
}: {
  city: string;
  /** The tile's side in px (48 on a card, 64 in the header); scales the code. */
  size: number;
  variant: CityTileStyle;
  /** The city's next event start (ISO), for the date style. */
  nextDate?: string;
  className?: string;
}) {
  const code = cityCode(city);
  const box = className ? `${s.tile} ${className}` : s.tile;

  if (variant === 'map') {
    const src = mapTile(city);
    if (src) {
      return (
        <span className={box}>
          <img src={src} alt="" className={s.map} draggable={false} />
          <span className={s.mapCode} style={{ fontSize: Math.round(size * 0.2) }}>
            {code}
          </span>
        </span>
      );
    }
  }

  if (variant === 'date' && nextDate) {
    const d = at(nextDate);
    return (
      <span className={`${box} ${s.leaf}`}>
        <span className={s.leafMonth} style={{ fontSize: Math.round(size * 0.2) }}>
          {d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}
        </span>
        <span className={s.leafDay} style={{ fontSize: Math.round(size * 0.42) }}>
          {d.getDate()}
        </span>
      </span>
    );
  }

  if (variant === 'mono') {
    return (
      <span className={`${box} ${s.mono}`} style={{ fontSize: Math.round(size * 0.29) }}>
        {code}
      </span>
    );
  }

  return <CityArt city={city} size={size} className={box} />;
}
