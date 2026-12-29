'use client';

import clsx from 'clsx';
import { useRef, type CSSProperties, type FocusEvent } from 'react';

import { FOCUS_AREA_CODES, FOCUS_AREA_COLORS, focusAreaName } from '@/services/events/focus-areas';

import { FocusDot } from './FocusDot';
import s from './FocusPills.module.scss';
import { useScrollEdges } from './useScrollEdges';

/**
 * Chrome leaves a partly cut pill where it is when the keyboard reaches it. Not for a mouse press: the pill would move
 * from under the pointer and the click would be lost.
 */
const revealFocused = ({ target }: FocusEvent<HTMLElement>) => {
  if (target.matches(':focus-visible')) {
    target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }
};

/**
 * The focus area pills under the All Events toolbar (LAB-3540 section 1): "All focus areas", then all four areas,
 * each with its count in the tab on show and its colour dot. An area with no events keeps its pill with a 0 count
 * (LAB-3550): there are only four, so a pick can show the empty state. Multi-select: a pill adds or removes its area,
 * and "All focus areas" clears them. It is the Focus area filter itself, so the page keeps it in `?focus=`.
 *
 * `bar` (LAB-3750, Polina's calm bar): the four areas inside the one filter row from 1024px. No "All focus areas" there,
 * as nothing picked already means all and "Clear all" undoes a pick, and a picked area wears a tint of its own colour.
 * Short of room it scrolls sideways, and fades at the side that has more.
 */
export function FocusPills({
  counts,
  selected,
  onChange,
  bar = false,
}: {
  /** How many events of the tab on show carry each focus area code. */
  counts: Map<string, number>;
  /** The codes in `?focus=`. */
  selected: string[];
  onChange: (codes: string[]) => void;
  bar?: boolean;
}) {
  const toggle = (code: string) =>
    onChange(
      selected.includes(code)
        ? selected.filter((c) => c !== code)
        : FOCUS_AREA_CODES.filter((c) => c === code || selected.includes(c)),
    );
  const rowRef = useRef<HTMLDivElement>(null);
  const edges = useScrollEdges(rowRef, bar);
  const fades = { '--fade-left': edges.left ? '20px' : '0px', '--fade-right': edges.right ? '20px' : '0px' };
  return (
    <div
      ref={rowRef}
      className={bar ? s.barAreas : s.row}
      style={bar ? (fades as CSSProperties) : undefined}
      onScroll={bar ? edges.onScroll : undefined}
      onFocus={bar ? revealFocused : undefined}
      role="group"
      aria-label={bar ? 'Focus area' : 'Focus areas'}
    >
      {!bar && (
        <button
          type="button"
          className={clsx(s.pill, !selected.length && s.active)}
          aria-pressed={!selected.length}
          onClick={() => selected.length && onChange([])}
        >
          All focus areas
        </button>
      )}
      {FOCUS_AREA_CODES.map((code) => {
        const on = selected.includes(code);
        return (
          <button
            key={code}
            type="button"
            className={clsx(s.pill, bar && s.barPill, on && (bar ? s.barTint : s.active))}
            style={bar ? ({ '--focus-c': FOCUS_AREA_COLORS[code] } as CSSProperties) : undefined}
            aria-pressed={on}
            onClick={() => toggle(code)}
          >
            <FocusDot color={FOCUS_AREA_COLORS[code]} className={s.dot} />
            {focusAreaName(code)} <span className={s.count}>{counts.get(code) ?? 0}</span>
          </button>
        );
      })}
    </div>
  );
}
