import { THUMBS } from '../event-drawer-redesign/mocks';

import { AbstractArt, type ArtPalette } from './AbstractArt';

/**
 * An event's picture, or abstract cover art when the event has none. Used everywhere a picture is
 * drawn: list cards, Near you tiles, the Week board's spanning cards, map venue pins and the
 * drawer's thumbnail.
 *
 * The placeholder is AbstractArt's mesh gradient, with no glyph. The slot never collapses, so a card
 * keeps its layout with or without a picture. `palette` colours the gradient (the events page passes
 * the event's focus-area palette, 2026-12-04).
 *
 * `className` sizes it (it fills that box); `wide` asks for the 16:9 crop of the picture.
 */
export const hasPhoto = (uid: string) => !!THUMBS[uid];

export function EventImage({
  uid,
  className,
  wide,
  palette,
}: {
  uid: string;
  className?: string;
  wide?: boolean;
  palette?: ArtPalette;
}) {
  const thumb = THUMBS[uid];
  if (thumb) {
    const src = wide ? thumb.replace('w=160&h=160', 'w=640&h=360') : thumb;
    return <img className={className} src={src} alt="" draggable={false} />;
  }
  return <AbstractArt seed={uid} className={className} palette={palette} />;
}
