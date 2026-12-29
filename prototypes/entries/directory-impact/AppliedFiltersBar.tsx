'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import clsx from 'clsx';

import { CloseIcon } from '@/components/icons';

// The applied-filter chip the events page, the job board and production's
// Candidates page already use: same chip, same grey ✕, same "Clear all".
import ep from '../events-page-redesign/EventsPageRedesignPrototype.module.scss';
import s from './AppliedFiltersBar.module.scss';

export interface AppliedChip {
  /** Stable React key, e.g. `tags:DeSci`. */
  id: string;
  label: string;
  onRemove: () => void;
  /** Already shown as a pressed pill right above the bar. */
  inPills?: boolean;
}

const GAP = 8;

/**
 * What the list is narrowed to, and how many it leaves (standup 2026-12-21:
 * "very hard the moment you start scrolling … the filter result count is not
 * very clear"). It heads the list and sticks to the top of the screen.
 *
 * - One line: chips that don't fit fold into "+N", which unfolds them in place.
 * - The pressed pill is not repeated as a chip; the count names it instead
 *   ("5 teams in Startups").
 * - A focus area is a pressed pill with its own ✕ right above, so it isn't
 *   repeated here until the pills have scrolled away (user, 2026-12-28; Etsy
 *   and Fiverr on Mobbin: chips are for choices you can't otherwise see).
 * - With a pill and no chips, the group's summary right above already says the
 *   count, so the bar shows only once that has scrolled away. It takes no
 *   height until then, so nothing moves.
 */
export function AppliedFiltersBar({
  count,
  chips: applied,
  onClearAll,
}: {
  count: string;
  chips: AppliedChip[];
  onClearAll: () => void;
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const quiet = applied.length === 0;
  const atRest = applied.filter((c) => !c.inPills);
  const chips = stuck ? applied : atRest;

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // ── How many chips fit ──
  const row = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(chips.length);
  const labels = chips.map((c) => c.label).join('|');

  useLayoutEffect(() => {
    const box = row.current;
    const rule = ruler.current;
    if (!box || !rule) return;
    const measure = () => {
      const widths = [...rule.children].map((c) => (c as HTMLElement).offsetWidth);
      const clear = applied.length > 1 ? widths[chips.length + 1] + GAP : 0;
      const more = widths[chips.length] + GAP;
      const room = box.clientWidth - clear;
      let used = 0;
      let n = 0;
      for (; n < chips.length; n += 1) {
        const next = used + widths[n] + (n ? GAP : 0);
        const last = n === chips.length - 1;
        if (next + (last ? 0 : more) > room) break;
        used = next;
      }
      // One chip always shows (its label shortens), so a filter is never only a number.
      setFit(Math.max(1, n));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [labels, chips.length, applied.length]);

  const hidden = chips.length - fit;
  const shown = expanded ? chips : chips.slice(0, fit);

  // Pressed from down the list: the list gets a new length under the reader, so
  // it starts again from its top instead of leaving them partway through.
  const act = (fn: () => void) => () => {
    if (stuck) sentinel.current?.scrollIntoView({ block: 'start' });
    fn();
  };

  return (
    <>
      <div ref={sentinel} className={s.sentinel} aria-hidden="true" />
      <div className={clsx(s.bar, stuck && s.stuck, quiet && s.quiet, stuck && !quiet && !atRest.length && s.grown)}>
        <div className={s.inner}>
          <p className={s.count} role="status">
            {count}
          </p>
          {chips.length === 0 && applied.length > 1 && (
            <button type="button" className={clsx(ep.clear, s.clear, s.clearAlone)} onClick={onClearAll}>
              Clear filters
            </button>
          )}
          {chips.length > 0 && (
            <div
              ref={row}
              className={clsx(s.chips, expanded && s.chipsOpen)}
              role="group"
              aria-label="Applied filters"
            >
              {shown.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  className={clsx(ep.chip, s.chip)}
                  onClick={act(chip.onRemove)}
                  title={chip.label}
                  aria-label={`Remove filter ${chip.label}`}
                >
                  <span className={s.chipLabel}>{chip.label}</span>
                  <CloseIcon width={12} height={12} className={ep.chipX} />
                </button>
              ))}
              {hidden > 0 && (
                <button
                  type="button"
                  className={clsx(ep.chip, s.more)}
                  aria-expanded={expanded}
                  aria-label={expanded ? 'Show fewer filters' : `Show ${hidden} more filters`}
                  onClick={() => setExpanded((v) => !v)}
                >
                  {expanded ? 'Show less' : `+${hidden}`}
                </button>
              )}
              {applied.length > 1 && (
                <button type="button" className={clsx(ep.clear, s.clear)} onClick={act(onClearAll)}>
                  Clear all
                </button>
              )}
            </div>
          )}
        </div>
        {/* Every chip at its full width, never seen: what the fit is measured on. */}
        {chips.length > 0 && (
          <div ref={ruler} className={s.ruler} aria-hidden="true">
            {chips.map((chip) => (
              <span key={chip.id} className={clsx(ep.chip, s.chip)}>
                <span className={s.chipLabel}>{chip.label}</span>
                <CloseIcon width={12} height={12} />
              </span>
            ))}
            <span className={clsx(ep.chip, s.more)}>+{chips.length}</span>
            <span className={clsx(ep.clear, s.clear)}>Clear all</span>
          </div>
        )}
      </div>
    </>
  );
}
