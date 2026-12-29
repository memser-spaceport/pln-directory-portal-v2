'use client';

import clsx from 'clsx';
import { useEffect, useRef, useState } from 'react';

import * as TooltipPrimitive from '@radix-ui/react-tooltip';

import { CheckIcon, ShareIcon } from '@/components/icons';
import { copyStateLabel, useCopyToClipboard } from '@/hooks/useCopyToClipboard';
// Production's ReferMenu popover (wrap / popover / title / item), as the prototypes' ShareMenu uses it.
import rs from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/components/ReferMenu/ReferMenu.module.scss';

// The product's callout: the core Tooltip's brand-blue `highlight` variant, by its stylesheet, opened
// from code the way PostNewsButton and HelpFeedbackMenu open theirs (the component only opens on hover).
import tip from '@/components/core/tooltip/tooltip.module.css';

import page from './EventsPageRedesignPrototype.module.scss';

/**
 * One Share button for the view (2026-12-04 review: "'Copy view link' isn't clear. One share button
 * that's clear and opens the 2 options: embed this view or share this view"). It replaces the
 * separate Copy view link and Embed buttons. Both options act on what's on screen: this view, this
 * tab and these filters. The copy uses production's copy hook (LAB-3480: one copied state).
 *
 * 2026-12-09: the popover says what the link holds, in one line under its title ("Opens the List
 * view, filtered to Neurotech +1.""). It replaced the share banner
 * that showed under the pill rows whenever a filter was applied: the scope is told where you share.
 */
/** Filter names written out in the popover's scope line before the rest fold into "+N". */
const SCOPE_SHOWN = 1;

export function ShareViewMenu({
  href,
  onEmbed,
  viewName,
  past,
  filters,
}: {
  href: () => string;
  onEmbed: () => void;
  /** "List view", "Month calendar", "Map view". */
  viewName: string;
  /** On the Past tab (List and Map only). */
  past: boolean;
  /** Applied filters in their chip labels ("Neurotech", "Lisbon"). */
  filters: string[];
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { copy, state } = useCopyToClipboard();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // The callout that took the share banner's place (2026-12-09): the first time a filter is applied,
  // the house callout opens under Share. Once per page load, not per filter. Like the other callouts
  // it stays until "Got it" or the button itself is pressed; it also goes when the filters are cleared.
  const hasFilters = filters.length > 0;
  const [hint, setHint] = useState<'idle' | 'showing' | 'done'>('idle');
  // Adjusted during render (React's "storing information from previous renders"), not in an effect.
  if (hint === 'idle' && hasFilters) setHint('showing');
  if (hint === 'showing' && !hasFilters) setHint('done');
  const dismissHint = () => setHint((h) => (h === 'showing' ? 'done' : h));

  return (
    <div className={rs.wrap} ref={wrapRef}>
      <TooltipPrimitive.Provider delayDuration={0}>
        <TooltipPrimitive.Root open={hint === 'showing' && !open}>
          <TooltipPrimitive.Trigger asChild>
            <button
              type="button"
              className={page.filtersBtn}
              aria-haspopup="menu"
              aria-expanded={open}
              aria-label="Share"
              onClick={() => {
                setOpen((v) => !v);
                dismissHint();
              }}
            >
              <ShareIcon width={16} height={16} />
              <span className={page.shareLabel}>Share</span>
            </button>
          </TooltipPrimitive.Trigger>
          <TooltipPrimitive.Portal>
            <TooltipPrimitive.Content
              side="bottom"
              align="end"
              sideOffset={8}
              // Radix re-renders the children into a hidden role="tooltip" node; an aria-label
              // replaces that copy with text so "Got it" is not read twice.
              aria-label="Share these events with the filters you picked."
              className={clsx(tip.tp, tip['tp--highlight'], page.shareTip)}
              onEscapeKeyDown={dismissHint}
              onPointerDownOutside={(e) => e.preventDefault()}
            >
              <p className={page.shareTipText}>Share these events with the filters you picked.</p>
              <button type="button" className={page.shareTipDismiss} onClick={dismissHint}>
                Got it
              </button>
              <TooltipPrimitive.Arrow className={tip['tp__arrow--highlight']} width={14} height={7} />
            </TooltipPrimitive.Content>
          </TooltipPrimitive.Portal>
        </TooltipPrimitive.Root>
      </TooltipPrimitive.Provider>
      {open && (
        <div className={clsx(rs.popover, page.sharePopover)} role="menu" aria-describedby="events-share-scope">
          <p className={rs.popoverTitle}>Share this view</p>
          <p className={page.shareScope} id="events-share-scope">
            {/* Live & upcoming is the default, so only Past is named. */}
            Opens {past && 'past events in '}the <strong>{viewName}</strong>
            {filters.length > 0 ? (
              <>
                , filtered to{' '}
                {/* One name, then "+N", so the line stays two lines however many filters are on
                    (2026-12-09: "it shouldn't grow too much", then "still too many" at two names).
                    The pill's title names the rest. */}
                {filters.slice(0, SCOPE_SHOWN).map((f, i) => (
                  <span key={f}>
                    {i > 0 && ', '}
                    <strong>{f}</strong>
                  </span>
                ))}
                {filters.length > SCOPE_SHOWN ? (
                  <>
                    {' '}
                    <span
                      className={page.shareScopeMore}
                      title={filters.slice(SCOPE_SHOWN).join(', ')}
                      aria-label={`and ${filters.slice(SCOPE_SHOWN).join(', ')}`}
                    >
                      +{filters.length - SCOPE_SHOWN}
                    </span>
                  </>
                ) : (
                  '.'
                )}
              </>
            ) : (
              ', no filters.'
            )}
          </p>
          <button
            type="button"
            role="menuitem"
            className={clsx(rs.item, state === 'copied' && rs.itemCopied)}
            onClick={() => copy(href())}
            aria-live="polite"
          >
            {state === 'copied' ? <CheckIcon width={18} height={18} /> : <LinkGlyph />}
            {copyStateLabel(state, 'Copy link', 'Link copied')}
          </button>
          <button
            type="button"
            role="menuitem"
            className={rs.item}
            onClick={() => {
              setOpen(false);
              onEmbed();
            }}
          >
            <EmbedGlyph />
            Embed on a website
          </button>
        </div>
      )}
    </div>
  );
}

const LinkGlyph = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden>
    <path
      d="M8.5 11.5a3 3 0 0 0 4.24 0l2.3-2.3a3 3 0 1 0-4.24-4.24l-1.1 1.1M11.5 8.5a3 3 0 0 0-4.24 0l-2.3 2.3a3 3 0 1 0 4.24 4.24l1.1-1.1"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** "</>", the Embed dialog's mark. */
const EmbedGlyph = () => (
  <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden>
    <path
      d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5M9 3l-2 10"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
