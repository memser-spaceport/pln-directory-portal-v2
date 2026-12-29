import s from './SubscribeMotion.module.scss';

/*
 * Subscribe → Your calendars, as a flight: the prototype's followFlight.ts (events-page-redesign, 2026-12-21). A chip
 * shaped like a row lifts off the pressed button, arcs over and drops into the row's slot, which opens while it flies.
 *
 * A page may render the card twice (All Events: side column, and above the list below 1200px), so the target is
 * whichever is visible. Off screen, the chip heads for the edge the card is behind and fades there. No card on the page,
 * reduced motion or no press to start from: it lands at once.
 */

const PIN_SVG =
  '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 14s4.5-4.1 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 9.9 8 14 8 14Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="8" cy="6.5" r="1.5" stroke="currentColor" stroke-width="1.5"/></svg>';

/** Well past the flight's 820ms (the prototype's fallback). */
const SAFETY_MS = 1600;

export const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** The visible card or list that shows Your calendars, if the page has one (`useYourCalendarsMotion().cardProps`). */
export const findYourCalendars = (): HTMLElement | null =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-your-calendars]')).find((el) => el.offsetParent !== null) ??
  null;

export const findRow = (card: HTMLElement, key: string): HTMLElement | null =>
  Array.from(card.querySelectorAll<HTMLElement>('[data-follow-key]')).find((el) => el.dataset.followKey === key) ??
  null;

const dot = (color?: string) => {
  const el = document.createElement('span');
  el.className = s.flyDot;
  if (color) el.style.background = color;
  return el;
};

function makeChip(label: string, dots: string[], city: boolean): HTMLElement {
  const chip = document.createElement('div');
  chip.className = s.flyChip;
  chip.dataset.flyChip = '';
  chip.setAttribute('aria-hidden', 'true');
  const mark = document.createElement('span');
  mark.className = s.flyMark;
  dots.forEach((color) => mark.appendChild(dot(color)));
  if (city) mark.insertAdjacentHTML('beforeend', PIN_SVG);
  if (!dots.length && !city) mark.appendChild(dot());
  const text = document.createElement('span');
  text.textContent = label;
  chip.append(mark, text);
  return chip;
}

export interface Flight {
  /** The pressed control's box, or null when no pointer pressed it. */
  from: DOMRect | null;
  /** The row's key in Your calendars. */
  key: string;
  label: string;
  /** Focus-area colours, one dot each, as the row draws them. */
  dots: string[];
  city: boolean;
  /** `flew`: the chip reached the row, which is already open (no grow on landing). */
  onLand: (flew: boolean) => void;
}

/** Starts the flight; the returned function ends it with no landing (the subscribe failed or was undone). */
export function flyToYourCalendars({ from, key, label, dots, city, onLand }: Flight): () => void {
  let over = false;
  let chip: HTMLElement | null = null;
  const end = () => {
    over = true;
    chip?.remove();
  };
  const land = (flew = false) => {
    if (over) return;
    end();
    onLand(flew);
  };
  if (!from || prefersReducedMotion() || !findYourCalendars()) {
    land();
    return end;
  }

  // Whatever happens to the flight, the row's content comes back.
  setTimeout(land, SAFETY_MS);

  // Two frames: the first commits the row (opening, content hidden), the second can measure it.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (over) return;
      const card = findYourCalendars();
      if (!card || typeof card.animate !== 'function') return land();
      const target = (findRow(card, key) ?? card).getBoundingClientRect();

      chip = makeChip(label, dots, city);
      document.body.appendChild(chip);

      const w = chip.offsetWidth;
      const h = chip.offsetHeight;
      const x0 = from.left + from.width / 2 - w / 2;
      const y0 = from.top + from.height / 2 - h / 2;
      const vh = window.innerHeight;
      const below = target.top > vh - h;
      const above = target.top + h < 0;
      const x1 = Math.min(Math.max(target.left, 8), window.innerWidth - w - 8);
      const y1 = below ? vh + 16 : above ? -h - 16 : target.top;
      const offscreen = below || above;
      // The arc: up over both ends, then the drop.
      const peak = Math.min(y0, y1) - (offscreen ? 32 : 72);
      const xm = x0 + (x1 - x0) * 0.55;
      const at = (x: number, y: number, scale = 1) => `translate(${x}px, ${y}px) scale(${scale})`;

      const anim = chip.animate(
        [
          { transform: at(x0, y0, 0.9), opacity: 0, offset: 0 },
          { transform: at(x0, y0 - 8, 1.06), opacity: 1, offset: 0.14 },
          { transform: at(xm, peak, 1.04), opacity: 1, offset: 0.5, easing: 'ease-in' },
          { transform: at(x1, y1 - (offscreen ? 0 : 6), 1), opacity: offscreen ? 0 : 1, offset: 0.88 },
          { transform: at(x1, y1, 1), opacity: offscreen ? 0 : 1, offset: 1 },
        ],
        { duration: 820, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' },
      );
      const done = () => land(!offscreen);
      anim.onfinish = done;
      anim.oncancel = done;
    }),
  );
  return end;
}
