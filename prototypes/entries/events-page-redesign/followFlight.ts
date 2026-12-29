/**
 * Follow → Your calendars, as a flight (2026-12-21, "make an animation where selected calendar is
 * going to the list of all, like dropping there"). A chip shaped like the card's row lifts off the
 * button you pressed, arcs over and drops into the row's slot, which opens up while it flies. On
 * landing the host plays the card's highlight (SidePlaces `justAdded`).
 *
 * The page renders the card twice (side column, and inline above the list below 1200px), so the
 * target is whichever is visible. Off screen (a phone, scrolled), the chip heads for the edge the
 * card is behind and fades there; the toast's Show finishes the trip. No card on the page (a
 * calendar's own page, Calendars), reduced motion or no press to start from: land at once.
 */
import s from './SidePlaces.module.scss';

const PIN_SVG =
  '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 14s4.5-4.1 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 9.9 8 14 8 14Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="8" cy="6.5" r="1.5" stroke="currentColor" stroke-width="1.5"/></svg>';

export function flyToYourCalendars({
  from,
  key,
  label,
  dots,
  city,
  onLand,
}: {
  /** The pressed control's box, or null when the follow didn't come from a press. */
  from: DOMRect | null;
  /** The row's key in Your calendars (SidePlaces `FollowItem.key`). */
  key: string;
  label: string;
  /** Focus-area colours, one dot each, as the row draws them. */
  dots: string[];
  city: boolean;
  /** `flew`: the chip flew and its row is already open (no grow on landing). */
  onLand: (flew: boolean) => void;
}) {
  let landed = false;
  const land = (flew = false) => {
    if (landed) return;
    landed = true;
    onLand(flew);
  };
  if (!from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return land();

  // Two frames: the first commits the row (opening, content hidden), the second can measure it.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const card = Array.from(document.querySelectorAll<HTMLElement>('[data-your-calendars]')).find(
        (el) => el.offsetParent !== null,
      );
      if (!card) return land();
      const row = Array.from(card.querySelectorAll<HTMLElement>('[data-follow-key]')).find(
        (el) => el.dataset.followKey === key,
      );
      const target = (row ?? card).getBoundingClientRect();

      const chip = document.createElement('div');
      chip.className = s.flyChip;
      chip.setAttribute('aria-hidden', 'true');
      const mark = document.createElement('span');
      mark.className = s.flyMark;
      dots.forEach((c) => {
        const d = document.createElement('span');
        d.className = s.followDot;
        d.style.background = c;
        mark.appendChild(d);
      });
      if (city) mark.insertAdjacentHTML('beforeend', PIN_SVG);
      if (!dots.length && !city) {
        const d = document.createElement('span');
        d.className = s.followDot;
        mark.appendChild(d);
      }
      const text = document.createElement('span');
      text.textContent = label;
      chip.append(mark, text);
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
      const done = () => {
        chip.remove();
        land(!offscreen);
      };
      anim.onfinish = done;
      anim.oncancel = done;
      setTimeout(done, 1600);
    }),
  );
}
