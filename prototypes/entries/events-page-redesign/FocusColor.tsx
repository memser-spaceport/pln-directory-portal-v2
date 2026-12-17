'use client';

import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';

import { FOCUS_COLORS, FOCUS_PALETTES, focusAreasOf, focusColor, leadFocus } from './mocks';
import tag from '@/components/ui/Tag/Tag.module.scss';
import s from './FocusColor.module.scss';

/**
 * Focus-area colour coding, everywhere an event shows (2026-12-04, "add color coding everywhere,
 * not only in the calendar"): calendar bars and cards, the cover gradient of events with no photo
 * (no area name and no ring on cards: "remove outline from the event image"), map pins and the map's
 * venue card. The focus pills carry each colour as the key.
 *
 * A multi-area event takes the colour of the area the page is filtered to, else its first area.
 * The page provides the filter once, so every surface agrees on an event's colour.
 */
const FocusPrefer = createContext<string[]>([]);

export function FocusPreferProvider({ value, children }: { value: string[]; children: ReactNode }) {
  return <FocusPrefer.Provider value={value}>{children}</FocusPrefer.Provider>;
}

/** The page's focus filter, for callers that colour many events in a loop (the map). */
export function useFocusPrefer() {
  return useContext(FocusPrefer);
}

/** The event's colour under the page's focus filter. */
export function useFocusColor(uid: string) {
  return focusColor(uid, useContext(FocusPrefer));
}

/** The cover-gradient palette for an event with no photo: its lead area's, or none (the default blue-green). */
export const focusPalette = (uid: string, prefer: string[]) => {
  const area = leadFocus(uid, prefer);
  return area ? FOCUS_PALETTES[area] : undefined;
};

export function useFocusPalette(uid: string) {
  return focusPalette(uid, useContext(FocusPrefer));
}

/** The area's colour as a small dot. */
export function FocusDot({ color, className }: { color: string; className?: string }) {
  return <span className={className ? `${s.dot} ${className}` : s.dot} style={{ background: color }} aria-hidden />;
}

/**
 * The event's focus areas as tags on its card (2026-12-04, "add focus area tags to the event cards"):
 * production Tag's classes on a span (Tag is a <button>, and the card already is one), the area's
 * colour as a faint ground and a dot. The filtered area leads.
 */
export function FocusTags({ uid, className }: { uid: string; className?: string }) {
  const prefer = useContext(FocusPrefer);
  const areas = [...focusAreasOf(uid)].sort((a, b) => Number(prefer.includes(b)) - Number(prefer.includes(a)));
  if (!areas.length) return null;
  return (
    <span className={className ? `${s.tags} ${className}` : s.tags}>
      {areas.map((a) => (
        <span
          key={a}
          className={`${tag.root} ${tag.default} ${s.tag}`}
          style={{ '--tag-color': `${FOCUS_COLORS[a]}14` } as CSSProperties}
        >
          <FocusDot color={FOCUS_COLORS[a]} />
          {a}
        </span>
      ))}
    </span>
  );
}
