'use client';

import clsx from 'clsx';

import { FOCUS_AREA_COVERS, leadFocusArea } from '@/services/events/focus-areas';
import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import { EventCover } from '@/components/page/events/EventCover/EventCover';
import { useFocusPreferred } from '@/components/page/events/focus-areas/FocusPreferContext';

import s from './EventImage.module.scss';

/**
 * An event's picture, or art when it has none. `className` sizes it; the slot never collapses, so a card keeps its
 * layout with or without a picture.
 * - With `cover` (the All Events page, LAB-3540 section 4): the generated cover, seeded by the event's uid, in its focus
 *   area's colours (a filtered area first), else in brand blue and green.
 * - Without it (LAB-3247): the brand placeholder, the PL gradient with a white calendar.
 */
export function EventImage({
  src,
  className,
  cover,
  size,
}: {
  src: string | null | undefined;
  className?: string;
  cover?: { uid: string; focusAreas: string[] };
  /** The widest CSS width of the slot, when it is small: the picture then loads a resized copy. */
  size?: number;
}) {
  const preferred = useFocusPreferred();
  if (src) {
    const picture = { className, src, alt: '', draggable: false, loading: 'lazy' } as const;
    return size ? <SmallPhoto {...picture} size={size} /> : <img {...picture} alt="" />;
  }
  if (cover) {
    const lead = leadFocusArea(cover.focusAreas, preferred);
    return <EventCover seed={cover.uid} colors={lead ? FOCUS_AREA_COVERS[lead] : undefined} className={className} />;
  }
  return (
    <span className={clsx(className, s.placeholder)} aria-hidden data-testid="event-image-placeholder">
      <svg viewBox="0 0 24 24" fill="none" className={s.mark}>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h12a2.5 2.5 0 0 1 2.5 2.5V10h-17z" fill="currentColor" />
        <path d="M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="15.5" cy="15.5" r="2" fill="currentColor" />
      </svg>
    </span>
  );
}
