'use client';

import { clsx } from 'clsx';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { CloseIcon } from '@/components/icons';

import { useChipFit } from './hooks/useChipFit';

import s from './AppliedFilterChips.module.scss';

export interface AppliedChip {
  id: string;
  label: string;
  onRemove: () => void;
}

interface Props {
  chips: AppliedChip[];
  onClearAll: () => void;
  /** "Clear all" shows from this many chips, below 1024px: from there the filter rail has its own. */
  clearAllFrom?: number;
  /** Keeps the chips on one line: long labels shorten, and the chips that do not fit fold into "+N". */
  isFolding?: boolean;
  /** Keeps every chip whole, on one line that scrolls sideways. Not with `isFolding`. */
  isScrolling?: boolean;
  /** Folding, on one line with the count: "Clear all" shows only where it fits, and "+N filters" can stand alone. */
  isTight?: boolean;
  /** Folding: every chip shows, on as many lines as it takes. */
  isExpanded?: boolean;
  onExpandedChange?: (isExpanded: boolean) => void;
  /** A page's own control after "Clear all". */
  extra?: ReactNode;
  /** Takes the focus when the viewer has removed the last chip, or cleared them all. */
  onEmptied?: () => void;
}

/** The filters a list is narrowed to, one chip each. Pressing a chip removes its filter. */
export function AppliedFilterChips(props: Props) {
  const {
    chips,
    onClearAll,
    clearAllFrom = 2,
    isFolding = false,
    isScrolling = false,
    isTight = false,
    isExpanded = false,
    onExpandedChange,
    extra,
    onEmptied,
  } = props;

  const rowRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const removed = useRef<{ id: string; heirs: string[] } | null>(null);

  // The chips the last press on "+N" brought in: they fade in, and no other chip does.
  const [unfoldedIds, setUnfoldedIds] = useState<string[]>([]);

  const hasClearAll = chips.length > 0 && chips.length >= clearAllFrom;
  const { fit, hasRoomForClearAll, isMeasured } = useChipFit({
    rowRef,
    rulerRef,
    labels: chips.map((chip) => chip.label),
    hasClearAll,
    isTight: isTight && !isExpanded,
    isEnabled: isFolding,
  });
  const hiddenCount = chips.length - fit;
  const hiddenNoun = hiddenCount === 1 ? 'filter' : 'filters';
  const shownChips = isExpanded ? chips : chips.slice(0, fit);

  // Nothing left to unfold. The tight line folds more than this one shows, so there the viewer folds it back.
  useLayoutEffect(() => {
    if (isExpanded && !isTight && isMeasured && hiddenCount <= 0) onExpandedChange?.(false);
  }, [isExpanded, isTight, isMeasured, hiddenCount, onExpandedChange]);

  // The pressed chip leaves the page and takes the focus with it: hand it to the next chip still there, or the last one
  // before it. It waits for the fold to settle, which can take the next chip off the row.
  useLayoutEffect(() => {
    if (!isMeasured || !removed.current || chips.some((chip) => chip.id === removed.current?.id)) return;
    const { heirs } = removed.current;
    removed.current = null;
    // The viewer has moved on to another control since: leave them there.
    if (document.activeElement && document.activeElement !== document.body) return;

    if (!chips.length) {
      onEmptied?.();
      return;
    }
    const buttons = [...(rowRef.current?.querySelectorAll<HTMLButtonElement>('[data-chip]') ?? [])];
    const heir = heirs.map((id) => buttons.find((button) => button.dataset.chip === id)).find(Boolean);
    (heir ?? buttons.at(-1))?.focus();
  }, [chips, isMeasured, onEmptied]);

  if (!chips.length) return null;

  const remove = (chip: AppliedChip, index: number) => {
    const before = chips.slice(0, index).reverse();
    removed.current = { id: chip.id, heirs: [...chips.slice(index + 1), ...before].map(({ id }) => id) };
    chip.onRemove();
  };

  const toggle = () => {
    setUnfoldedIds(isExpanded ? [] : chips.slice(fit).map(({ id }) => id));
    onExpandedChange?.(!isExpanded);
  };

  const clearAll = () => {
    removed.current = { id: chips[0].id, heirs: [] };
    onClearAll();
  };

  const row = (
    <div
      ref={rowRef}
      className={clsx(
        s.chips,
        isFolding && s.folding,
        isScrolling && s.scrolling,
        isFolding && isExpanded && s.expanded,
        !isMeasured && s.unmeasured,
      )}
      role="group"
      aria-label="Applied filters"
    >
      {shownChips.map((chip, index) => (
        <button
          key={chip.id}
          type="button"
          data-chip={chip.id}
          className={clsx(s.chip, isExpanded && unfoldedIds.includes(chip.id) && s.unfolded)}
          onClick={() => remove(chip, index)}
          title={isFolding ? chip.label : undefined}
          aria-label={`Remove filter ${chip.label}`}
        >
          {isFolding ? <span className={s.label}>{chip.label}</span> : chip.label}
          <CloseIcon width={12} height={12} />
        </button>
      ))}
      {(hiddenCount > 0 || isExpanded) && (
        <button
          type="button"
          className={clsx(s.chip, s.more)}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? 'Show fewer filters' : `Show ${hiddenCount}${fit ? ' more' : ''} ${hiddenNoun}`}
          onClick={toggle}
        >
          {isExpanded ? 'Show less' : `+${hiddenCount}${fit ? '' : ` ${hiddenNoun}`}`}
        </button>
      )}
      {hasClearAll && hasRoomForClearAll && (
        <button type="button" className={s.clear} onClick={clearAll}>
          Clear all
        </button>
      )}
      {extra}
    </div>
  );

  if (!isFolding) return row;

  return (
    <div className={s.fold}>
      {row}
      {/* Every chip at its full width, never seen: what the fit is measured on. */}
      <div ref={rulerRef} className={clsx(s.folding, s.ruler)} aria-hidden="true">
        {chips.map((chip) => (
          <span key={chip.id} className={s.chip}>
            <span className={s.label}>{chip.label}</span>
            <CloseIcon width={12} height={12} />
          </span>
        ))}
        <span className={clsx(s.chip, s.more)}>+{chips.length}</span>
        <span className={s.clear}>Clear all</span>
      </div>
    </div>
  );
}
