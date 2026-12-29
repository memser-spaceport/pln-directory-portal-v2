'use client';

import clsx from 'clsx';
import type { MouseEvent } from 'react';
import { create } from 'zustand';

import type { CalendarFilters, CalendarFollowTarget } from '@/services/events/calendars.types';
import { FOCUS_AREA_COLORS } from '@/services/events/focus-areas';

import { findRow, findYourCalendars, flyToYourCalendars, prefersReducedMotion } from './flyToYourCalendars';
import s from './SubscribeMotion.module.scss';

/*
 * What moves when a member subscribes to a calendar or makes one (LAB-3705), ported from the prototype
 * (events-page-redesign, 2026-12-21: "it's not obvious what happens when you follow a calendar"). The new row flies in
 * and lights up; the toast's Show scrolls to it and plays that again. The buttons, the modal and the list are far apart,
 * so they meet in this store.
 *
 * A list of Your calendars takes part by spreading `useYourCalendarsMotion()`'s props: `cardProps` on the element that
 * holds it and `rowProps(key)` on each `<li>`. Only All Events' card does:
 * the prototype's Calendars page has no motion.
 */

/** How long a subscription counts as new: the highlight's 2400ms and a little. */
const NEW_MS = 2600;
/** Show replays the highlight once its smooth scroll has landed, so it is not missed mid-scroll. */
const SCROLL_MS = 450;

interface SubscribeMotionState {
  /** The row the chip is flying to: open, its content hidden. */
  incoming: string | null;
  /** The row that just joined; `landed` when the chip reached it. */
  justAdded: { key: string; landed: boolean } | null;
}

const useSubscribeMotionStore = create<SubscribeMotionState>(() => ({ incoming: null, justAdded: null }));
const { getState, setState } = useSubscribeMotionStore;

/** A row's key: a calendar's uid, a focus area's code, a city whatever its case. */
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

/** The pressed button's box, where the chip starts; null for a keyboard press, which lands in place. */
export const pressBox = (event: MouseEvent<HTMLElement>): DOMRect | null =>
  event.detail > 0 ? event.currentTarget.getBoundingClientRect() : null;

let newTimer: ReturnType<typeof setTimeout> | undefined;
let marking = 0;

function markAdded(key: string, landed: boolean) {
  clearTimeout(newTimer);
  const turn = ++marking;
  const mark = () => {
    if (turn !== marking) return;
    setState({ justAdded: { key, landed } });
    newTimer = setTimeout(() => setState({ justAdded: null }), NEW_MS);
  };
  if (!getState().justAdded) return mark();
  // One is still playing: a frame without its class, so the same animation starts over.
  setState({ justAdded: null });
  requestAnimationFrame(() => requestAnimationFrame(mark));
}

const flights = new Map<string, () => void>();

/** Ends what a subscription started, with no landing: the API refused it, or the member took it back. */
export function cancelSubscribeMotion(key: string) {
  flights.get(key)?.();
  flights.delete(key);
  const { incoming, justAdded } = getState();
  if (incoming === key) setState({ incoming: null });
  if (justAdded?.key === key) {
    clearTimeout(newTimer);
    setState({ justAdded: null });
  }
}

/** Flies a new subscription from the press into Your calendars, then lights its row up. */
export function launchSubscribeMotion({
  from,
  target,
  label,
  filters,
}: {
  from: DOMRect | null;
  target: CalendarFollowTarget;
  label: string;
  /** A calendar's filters, for its dots and pin. */
  filters?: CalendarFilters;
}) {
  const key = followKey(target);
  cancelSubscribeMotion(key);
  const focus = target.type === 'FOCUS_AREA' ? [target.value.toUpperCase()] : (filters?.focus ?? []);
  if (from) setState({ incoming: key });
  let landed = false;
  const cancel = flyToYourCalendars({
    from,
    key,
    label,
    dots: focus.map((code) => FOCUS_AREA_COLORS[code]).filter(Boolean),
    city: target.type === 'CITY' || !!filters?.city.length,
    onLand: (flew) => {
      landed = true;
      flights.delete(key);
      if (getState().incoming === key) setState({ incoming: null });
      markAdded(key, flew);
    },
  });
  if (!landed) flights.set(key, cancel);
}

/**
 * The toast's Show, or undefined on a page without the card: scrolls to it and lights the row up again,
 * if it is still there: the toast outlives a subscription taken back.
 */
export function showInYourCalendars(target: CalendarFollowTarget): (() => void) | undefined {
  if (!findYourCalendars()) return undefined;
  const key = followKey(target);
  return () => {
    const card = findYourCalendars();
    if (!card) return;
    const reduce = prefersReducedMotion();
    // A list taller than the window would centre on other rows.
    const goal = card.offsetHeight > window.innerHeight ? (findRow(card, key) ?? card) : card;
    goal.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    setTimeout(
      () => {
        const now = findYourCalendars();
        if (now && findRow(now, key)) markAdded(key, false);
      },
      reduce ? 0 : SCROLL_MS,
    );
  };
}

/** What a list of Your calendars spreads on its elements to take part. */
export function useYourCalendarsMotion() {
  const { incoming, justAdded } = useSubscribeMotionStore();
  return {
    /** The element that holds the list: where the chip flies and Show scrolls. */
    cardProps: { 'data-your-calendars': true },
    /** On that element when it is a white card with a border: it lights up. */
    cardClassName: justAdded ? s.cardPulse : undefined,
    /** On the card's bell. */
    bellClassName: justAdded ? s.bellRing : undefined,
    rowProps: (key: string) => ({
      'data-follow-key': key,
      className:
        clsx(
          incoming === key && s.rowIncoming,
          // After a flight the row is already open: it only glows, it doesn't grow again.
          justAdded?.key === key && (justAdded.landed ? s.rowLanded : s.rowNew),
        ) || undefined,
    }),
  };
}
