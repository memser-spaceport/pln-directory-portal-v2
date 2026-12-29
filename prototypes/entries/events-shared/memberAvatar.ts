import { createAvatar } from '@dicebear/core';
import { shapes } from '@dicebear/collection';

/**
 * The no-photo member avatar for the events surfaces, made stricter (user ask,
 * 2026-12-15: "change members thumbnails to more strict", on the events page).
 * Same DiceBear `shapes` art as production's `getDefaultAvatar`, so each person
 * keeps their shapes, but in one neutral slate instead of the default orange /
 * teal / navy mix: the page's colour belongs to the focus areas and the event
 * covers, and a facepile is a count, not a feature. Greys are the PL neutral
 * inks (#455468 secondary, #8897ae tertiary) and a pale slate ground.
 * Deviation from production, on purpose.
 */
const GROUND = ['e9edf3'];
const SHAPES = ['455468', '8897ae', 'c3ccd9'];

const cache = new Map<string, string>();

export function memberAvatar(seed: string): string {
  const hit = cache.get(seed);
  if (hit) return hit;
  const uri = createAvatar(shapes, {
    seed,
    backgroundColor: GROUND,
    shape1Color: SHAPES,
    shape2Color: SHAPES,
    shape3Color: SHAPES,
  }).toDataUri();
  cache.set(seed, uri);
  return uri;
}
