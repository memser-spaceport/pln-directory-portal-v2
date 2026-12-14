'use client';

import clsx from 'clsx';
import type { CSSProperties } from 'react';

import tag from '@/components/ui/Tag/Tag.module.scss';
import { FOCUS_AREA_COLORS, focusAreaName, sortFocusAreas } from '@/services/events/focus-areas';

import { FocusDot } from './FocusDot';
import { useFocusPreferred } from './FocusPreferContext';
import s from './FocusTags.module.scss';

/**
 * Every focus area of an event as a tag under its title (LAB-3540 section 3): `Tag`'s classes on a span, since the card
 * is already a button, with the area's colour as an 8% ground and a dot. The area the page is filtered to comes first.
 * Nothing for an event with no focus area.
 */
export function FocusTags({ codes, className }: { codes: string[]; className?: string }) {
  const areas = sortFocusAreas(codes, useFocusPreferred());
  if (!areas.length) return null;
  return (
    <span className={clsx(s.tags, className)} data-testid="event-focus-tags">
      {areas.map((code) => (
        <span
          key={code}
          className={clsx(tag.root, tag.default, s.tag)}
          // 14 is 8% opacity in hex.
          style={{ '--tag-color': `${FOCUS_AREA_COLORS[code]}14` } as CSSProperties}
        >
          <FocusDot color={FOCUS_AREA_COLORS[code]} />
          {focusAreaName(code)}
        </span>
      ))}
    </span>
  );
}
