/**
 * How many cards of a list ask for their pictures at once: the first two rows on a desktop, more than a phone shows.
 * The browser fetches the others as the visitor scrolls near them (LAB-3835).
 */
const FIRST_SCREEN_CARDS = 8;

export const isFirstScreenCard = (index: number) => index < FIRST_SCREEN_CARDS;
