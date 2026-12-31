import { IMAGE_REMOTE_PATTERNS } from '@/utils/image-remote-patterns';

/**
 * The width of the resized copy. It is the one that `next/image` asks for on the Members, Teams and Projects cards (72px on
 * a 2x screen), so a small photo elsewhere reuses the card's copy. Each new width, quality or picture is one more paid
 * resize: do not add one here without a decision (LAB-3835).
 *
 * One width for all small boxes, not a 96px one for the smallest: the boxes crop a photo to fill them, and a 96px wide
 * copy of a photo that is not square has too few rows.
 */
const COPY_WIDTH = 256;

const HOSTS: string[] = IMAGE_REMOTE_PATTERNS.map((pattern) => pattern.hostname);

/** The image endpoint refuses other hosts and SVGs. Generated avatars and our own icons are small already. */
function isResizable(url: string): boolean {
  // The address comes from the API: a value that is not a string must not take the page down.
  if (typeof url !== 'string' || !url.startsWith('https://')) return false;
  try {
    const { hostname, pathname } = new URL(url);
    return HOSTS.includes(hostname) && !/\.svg$/i.test(pathname);
  } catch {
    return false;
  }
}

/** The address of the resized copy of a photo, or null when the photo must stay as it is. */
export function smallPhotoCopy(url: string): string | null {
  return isResizable(url) ? `/_next/image?url=${encodeURIComponent(url)}&w=${COPY_WIDTH}&q=75` : null;
}

/**
 * Whether a loaded copy is too small for its box: a very wide or tall picture that was cut down to `COPY_WIDTH` and has
 * fewer rows than a square box needs on this screen. A copy narrower than that is the whole picture. The box is measured,
 * because it can be narrower on a phone; `size`, the widest one, stands in for a box that is not laid out.
 */
export function isCopyTooSmall(
  img: { naturalWidth: number; naturalHeight: number; clientWidth: number },
  size: number,
): boolean {
  if (img.naturalWidth !== COPY_WIDTH) return false;
  const density = Math.min(window.devicePixelRatio || 1, 3);
  const pixels = Math.min(img.naturalWidth, img.naturalHeight);
  // The widest box first: most copies are enough for it, and then the browser is not asked to measure.
  return pixels < size * density && pixels < (img.clientWidth || size) * density;
}
