'use client';

import clsx from 'clsx';

import { FOCUS_AREA_CODES, FOCUS_AREA_COLORS, focusAreaName } from '@/services/events/focus-areas';

import { FocusDot } from './FocusDot';
import s from './FocusPills.module.scss';

/**
 * The focus area pill row under the All Events toolbar (LAB-3540 section 1): "All focus areas", then each area with
 * events in the tab on show, with its count and its colour dot. Multi-select: a pill adds or removes its area, and "All
 * focus areas" clears them. It is the Focus area filter itself, so the page keeps it in `?focus=`.
 */
export function FocusPills({
  counts,
  selected,
  onChange,
}: {
  /** How many events of the tab on show carry each focus area code. */
  counts: Map<string, number>;
  /** The codes in `?focus=`. */
  selected: string[];
  onChange: (codes: string[]) => void;
}) {
  const shown = FOCUS_AREA_CODES.filter((code) => (counts.get(code) ?? 0) > 0 || selected.includes(code));
  if (!shown.length) return null;
  const toggle = (code: string) =>
    onChange(
      selected.includes(code)
        ? selected.filter((c) => c !== code)
        : FOCUS_AREA_CODES.filter((c) => c === code || selected.includes(c)),
    );
  return (
    <div className={s.row} role="group" aria-label="Focus areas">
      <button
        type="button"
        className={clsx(s.pill, !selected.length && s.active)}
        aria-pressed={!selected.length}
        onClick={() => selected.length && onChange([])}
      >
        All focus areas
      </button>
      {shown.map((code) => {
        const on = selected.includes(code);
        return (
          <button
            key={code}
            type="button"
            className={clsx(s.pill, on && s.active)}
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
