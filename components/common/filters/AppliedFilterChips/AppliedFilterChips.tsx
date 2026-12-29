'use client';

import { useLayoutEffect, useRef } from 'react';

import { CloseIcon } from '@/components/icons';

import s from './AppliedFilterChips.module.scss';

export interface AppliedChip {
  id: string;
  label: string;
  onRemove: () => void;
}

interface Props {
  chips: AppliedChip[];
  onClearAll: () => void;
  /** "Clear all" shows from this many chips. */
  clearAllFrom?: number;
}

/** The filters a list is narrowed to, one chip each. Pressing a chip removes its filter. */
export function AppliedFilterChips({ chips, onClearAll, clearAllFrom = 1 }: Props) {
  const rowRef = useRef<HTMLDivElement>(null);
  const removed = useRef<{ id: string; index: number } | null>(null);

  // The pressed chip leaves the page and takes the focus with it: hand it to the chip in its place, or the last one.
  useLayoutEffect(() => {
    if (!removed.current || chips.some((chip) => chip.id === removed.current?.id)) return;
    const { index } = removed.current;
    removed.current = null;
    // The viewer has moved on to another control since: leave them there.
    if (document.activeElement && document.activeElement !== document.body) return;

    const buttons = rowRef.current?.querySelectorAll<HTMLButtonElement>('[data-chip]');
    buttons?.[Math.min(index, buttons.length - 1)]?.focus();
  }, [chips]);

  if (!chips.length) return null;

  const remove = (chip: AppliedChip, index: number) => {
    removed.current = { id: chip.id, index };
    chip.onRemove();
  };

  return (
    <div ref={rowRef} className={s.chips} role="group" aria-label="Applied filters">
      {chips.map((chip, index) => (
        <button
          key={chip.id}
          type="button"
          data-chip
          className={s.chip}
          onClick={() => remove(chip, index)}
          aria-label={`Remove filter ${chip.label}`}
        >
          {chip.label}
          <CloseIcon width={12} height={12} />
        </button>
      ))}
      {chips.length >= clearAllFrom && (
        <button type="button" className={s.clear} onClick={onClearAll}>
          Clear all
        </button>
      )}
    </div>
  );
}
