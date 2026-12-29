'use client';

import { clsx } from 'clsx';
import { useRef, useState } from 'react';
import { useMedia } from 'react-use';

import { AppliedFilterChips, type AppliedChip } from '../AppliedFilterChips';
import { useIsStuck } from './hooks/useIsStuck';

import s from './AppliedFiltersBar.module.scss';

/** Below `tablet-portrait` in styles/media.scss. */
const PHONE_QUERY = '(max-width: 639px)';

interface Props {
  /** How many the list holds: "29 teams", or "5 teams in Startups" for a pressed pill. */
  count: string;
  /** The count is still the previous list's. */
  isCountStale?: boolean;
  chips: AppliedChip[];
  onClearAll: () => void;
  onEmptied?: () => void;
  /** Off: nothing narrows the list. The bar stays mounted, so the focus of the last removed chip is handed over. */
  isShown: boolean;
  /** Sets where the bar sticks and how far it reaches: see the variables in the styles. */
  className?: string;
}

/**
 * What a list is narrowed to and how many it leaves (LAB-3820, the directory-impact prototype). It heads the list and
 * sticks to the top of the screen. With no chips (only a pill is pressed, and its summary above has the count) it takes
 * no height, and drops in once that summary has scrolled away. On a phone it is two lines, and one while it is stuck.
 */
export function AppliedFiltersBar(props: Props) {
  const { count, isCountStale, chips, onClearAll, onEmptied, isShown, className } = props;

  const startRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLSpanElement>(null);
  const { isStuck, hasChanged } = useIsStuck(sentinelRef);
  const isPhone = useMedia(PHONE_QUERY, false);
  const [isExpanded, setIsExpanded] = useState(false);
  // A phone's stuck bar is one line, so more of the list shows. Unfolded, it is as tall as it needs.
  const isTight = isStuck && isPhone;

  // Pressed from down the list: the list gets a new length under the reader, so it starts again from its top.
  const fromListStart = (change: () => void) => () => {
    if (isStuck) {
      // Instant: the page scrolls smoothly by default, and the focus moving to the next chip would stop it halfway.
      startRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    change();
  };

  return (
    <>
      <div ref={startRef} className={clsx(s.start, className)}>
        <span ref={sentinelRef} className={s.sentinel} aria-hidden="true" />
        {/* Out of the bar, which can be hidden until it sticks: read out when the list changes, not on scroll. */}
        <span className={s.live} role="status">
          {isShown && !isCountStale && count}
        </span>
      </div>
      <div
        className={clsx(
          s.bar,
          isStuck && s.stuck,
          hasChanged && s.moving,
          isTight && !isExpanded && chips.length > 0 && s.tight,
          !chips.length && s.quiet,
          className,
        )}
        data-stuck={isStuck}
        hidden={!isShown}
      >
        <div className={clsx(s.inner, isExpanded && s.open)}>
          <p className={clsx(s.count, isCountStale && s.stale)} aria-hidden="true">
            {isShown && count}
          </p>
          <AppliedFilterChips
            chips={chips.map((chip) => ({ ...chip, onRemove: fromListStart(chip.onRemove) }))}
            onClearAll={fromListStart(onClearAll)}
            onEmptied={onEmptied}
            isFolding
            isTight={isTight}
            isExpanded={isExpanded}
            onExpandedChange={setIsExpanded}
          />
        </div>
      </div>
    </>
  );
}
