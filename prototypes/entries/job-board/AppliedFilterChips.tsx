'use client';

import { CloseIcon } from '@/components/icons';

// The events page's applied-filter chips, reused rather than redrawn: the same
// 28px control chip with a grey ✕ and a brand "Clear all" text button.
import ep from '../events-page-redesign/EventsPageRedesignPrototype.module.scss';

import s from './AppliedFilterChips.module.scss';

export interface AppliedChip {
  /** Stable React key, e.g. `focus:Storage`. */
  id: string;
  label: string;
  onRemove: () => void;
}

/**
 * What the rail is narrowed to, above the results (standup 2026-12-14: "show
 * WHAT filters are selected, not only a count"). Each chip removes one value;
 * Clear all appears once there are two or more. Nothing renders with no
 * filters, so the list does not move for someone who never touched the rail.
 */
export function AppliedFilterChips({ chips, onClearAll }: { chips: AppliedChip[]; onClearAll: () => void }) {
  if (!chips.length) return null;
  return (
    <div className={`${ep.chips} ${s.chips}`} aria-label="Applied filters">
      {chips.map((chip) => (
        <button
          key={chip.id}
          type="button"
          className={ep.chip}
          onClick={chip.onRemove}
          aria-label={`Remove filter ${chip.label}`}
        >
          {chip.label}
          <CloseIcon width={12} height={12} className={ep.chipX} />
        </button>
      ))}
      {chips.length > 1 && (
        <button type="button" className={ep.clear} onClick={onClearAll}>
          Clear all
        </button>
      )}
    </div>
  );
}
