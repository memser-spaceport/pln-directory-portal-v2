import type { CalendarFollowTarget } from '@/services/events/calendars.types';

/*
 * All Events' "Your calendars" card, found on the page: where the toast's Show scrolls, and which row a subscription is
 * (LAB-3705). The buttons, the modal and the card are far apart, so they meet in the DOM.
 */

/** On the element that holds the list. */
export const YOUR_CALENDARS_PROPS = { 'data-your-calendars': true };

/** A row's key, in its `data-follow-key`: a calendar's uid, a focus area's code, a city whatever its case. */
export function followKey(target: CalendarFollowTarget): string {
  switch (target.type) {
    case 'EVENT_CALENDAR':
      return `cal:${target.value}`;
    case 'FOCUS_AREA':
      return `focus:${target.value.toUpperCase()}`;
    case 'CITY':
      return `city:${target.value.toLowerCase()}`;
  }
}

/** The page renders the card twice (side column, and above the list below 1200px): the visible one. */
const findYourCalendars = (): HTMLElement | null =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-your-calendars]')).find((el) => el.offsetParent !== null) ??
  null;

export const findRow = (card: HTMLElement, key: string): HTMLElement | null =>
  Array.from(card.querySelectorAll<HTMLElement>('[data-follow-key]')).find((el) => el.dataset.followKey === key) ??
  null;

/** The toast's Show, or undefined on a page without the card: scrolls to it. */
export function showInYourCalendars(target: CalendarFollowTarget): (() => void) | undefined {
  if (!findYourCalendars()) return undefined;
  return () => {
    const card = findYourCalendars();
    if (!card) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    // A list taller than the window would centre on other rows.
    const goal = card.offsetHeight > window.innerHeight ? (findRow(card, followKey(target)) ?? card) : card;
    goal.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  };
}
