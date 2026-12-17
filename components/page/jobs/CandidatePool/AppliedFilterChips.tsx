'use client';

import { CloseIcon } from '@/components/icons';

import s from './AppliedFilterChips.module.scss';

export interface AppliedChip {
  id: string;
  label: string;
  onRemove: () => void;
}

export function AppliedFilterChips({ chips, onClearAll }: { chips: AppliedChip[]; onClearAll: () => void }) {
  if (!chips.length) return null;
  return (
    <div className={s.chips} aria-label="Applied filters">
      {chips.map((chip) => (
        <button
          key={chip.id}
          type="button"
          className={s.chip}
          onClick={chip.onRemove}
          aria-label={`Remove filter ${chip.label}`}
        >
          {chip.label}
          <CloseIcon width={12} height={12} />
        </button>
      ))}
      {chips.length > 1 && (
        <button type="button" className={s.clear} onClick={onClearAll}>
          Clear all
        </button>
      )}
    </div>
  );
}
