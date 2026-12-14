/** A story in its band, with its index in the page's rendered order (the analytics `position`). */
export interface PlacedStory<T> {
  item: T;
  position: number;
}

/**
 * One band of the news page's front page (LAB-3607):
 * - `lead`: a wide story with media, beside a column of up to 2 stories without media (`side`). `flip` puts the lead
 *   on the right (from 1200px). With `side` empty the lead takes the full width.
 * - `row`: 3 stories with media, or 2 sharing the width at the end.
 * - `list`: the stories without media left over once the media stories run out, 3 to a row (from 960px).
 */
export type FrontPageBand<T> =
  | { kind: 'lead'; lead: PlacedStory<T>; side: PlacedStory<T>[]; flip: boolean }
  | { kind: 'row'; items: PlacedStory<T>[] }
  | { kind: 'list'; items: PlacedStory<T>[] };

/**
 * Places the filtered, sorted stories in bands: a lead beside 2 stories without media, then a row of 3 with media; the
 * lead swaps sides each band. Stories with media keep their order among themselves, and so do stories without, so a
 * story without media can sit beside a much newer lead.
 *
 * Fallbacks (the ticket's assumptions):
 * - Fewer than 2 stories without media left: the band takes the 1 there is. With none left, the rest of the media
 *   stories go in rows of 3; a last 2 share a row, and a last 1 is a full-width lead.
 * - 2 media stories left after a band: they share a row. 1 left: it leads the next band.
 * - Stories without media left once the media stories run out: one `list` band, 3 to a row.
 *
 * `hasMedia` must be the card's own rule for drawing media, so the layout and the card never disagree.
 */
export function buildFrontPageBands<T>(stories: readonly T[], hasMedia: (story: T) => boolean): FrontPageBand<T>[] {
  const media = stories.filter(hasMedia);
  const plain = stories.filter((story) => !hasMedia(story));
  const bands: FrontPageBand<T>[] = [];
  let position = 0;
  const place = (items: T[]) => items.map((item) => ({ item, position: position++ }));
  let flip = false;

  while (media.length > 0) {
    if (plain.length === 0) {
      while (media.length >= 2) bands.push({ kind: 'row', items: place(media.splice(0, 3)) });
      if (media.length === 1) bands.push({ kind: 'lead', lead: place(media.splice(0, 1))[0], side: [], flip: false });
      break;
    }
    const [lead] = place(media.splice(0, 1));
    bands.push({ kind: 'lead', lead, side: place(plain.splice(0, 2)), flip });
    flip = !flip;
    if (media.length >= 2) bands.push({ kind: 'row', items: place(media.splice(0, 3)) });
  }

  if (plain.length > 0) bands.push({ kind: 'list', items: place(plain) });
  return bands;
}
