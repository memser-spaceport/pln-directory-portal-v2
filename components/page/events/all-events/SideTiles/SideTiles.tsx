'use client';

import clsx from 'clsx';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

import { ChevronDownIcon } from '@/components/icons';
import {
  SHOW_YOUR_CALENDARS_EVENT,
  YOUR_CALENDARS_PROPS,
} from '@/components/page/events/calendars/yourCalendarsOnPage';

import s from './SideTiles.module.scss';

export type SideTileId = 'going' | 'calendars' | 'near-you';

export interface SideTile {
  id: SideTileId;
  glyph: ReactNode;
  label: string;
  /** What is in it, in a word or two: "Jan 14 +2", "3", "Set city". */
  value: ReactNode;
  /** The side card's content, without its heading: the tile is the heading. */
  body: ReactNode;
}

/**
 * The side cards above the list below 1200px (LAB-3823, the prototype's SidePlaces of 2026-12-29): one short card with a
 * tile each, side by side, so the first event stays near the top. A press opens a tile's content under the row, one at
 * a time; a second press closes it.
 *
 * Every panel stays in the page, hidden: a Subscribe in one still shows its toast after another tile is opened. The
 * toast's Show opens Calendars (`showInYourCalendars`).
 */
export function SideTiles({ tiles, onOpenTile }: { tiles: SideTile[]; onOpenTile: (id: SideTileId) => void }) {
  const uid = useId();
  const [picked, setPicked] = useState<SideTileId | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const hasCalendars = tiles.some((tile) => tile.id === 'calendars');
  const shown = tiles.length > 0;
  // A tile that went while open ("All Lisbon events" picks the city) comes back closed.
  if (picked && !tiles.some((tile) => tile.id === picked)) setPicked(null);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    // At once: Show measures the open card and scrolls to it right after.
    const showCalendars = () => flushSync(() => setPicked('calendars'));
    strip.addEventListener(SHOW_YOUR_CALENDARS_EVENT, showCalendars);
    return () => strip.removeEventListener(SHOW_YOUR_CALENDARS_EVENT, showCalendars);
  }, [shown]);

  if (!shown) return null;
  const press = (id: SideTileId) => {
    if (picked !== id) onOpenTile(id);
    setPicked(picked === id ? null : id);
  };
  return (
    <div ref={stripRef} className={s.strip} data-side-card {...(hasCalendars ? YOUR_CALENDARS_PROPS : {})}>
      <div className={s.tiles}>
        {tiles.map(({ id, glyph, label, value }) => (
          <button
            key={id}
            type="button"
            className={clsx(s.tile, picked === id && s.tileOpen)}
            aria-expanded={picked === id}
            aria-controls={`${uid}-${id}`}
            onClick={() => press(id)}
          >
            <span className={s.tileLabel}>
              {glyph}
              <span className={s.tileText}>{label}</span>
            </span>{' '}
            <span className={s.tileValue}>
              <span className={s.tileText}>{value}</span>
              <ChevronDownIcon aria-hidden className={clsx(s.chevron, picked === id && s.chevronOpen)} />
            </span>
          </button>
        ))}
      </div>
      {tiles.map(({ id, label, body }) => (
        <section key={id} id={`${uid}-${id}`} className={s.panel} aria-label={label} hidden={picked !== id}>
          {body}
        </section>
      ))}
    </div>
  );
}
