'use client';

import clsx from 'clsx';
import { useId, useRef, useState, type Ref } from 'react';
import { Menu } from '@base-ui-components/react/menu';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { useMedia } from 'react-use';

import { CheckIcon, ShareIcon } from '@/components/icons';
import { CopyStatus } from '@/components/ui/CopyStatus';
import { copyStateLabel, useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { useIsOnScreen } from '@/hooks/useIsOnScreen';
import { useOneTimeCallout } from '@/hooks/useOneTimeCallout';
// The product's callout tooltip, the brand-blue `highlight` variant, as the header's Help callout uses it (HelpMenu).
import tip from '@/components/core/tooltip/tooltip.module.css';

import { EmbedIcon } from './icons';
import page from './AllEventsPage.module.scss';
import s from './ShareMenu.module.scss';

/** The share tip: once per visitor, across devices for a member (`useOneTimeCallout`). */
export const SHARE_TIP_KEY = 'events_share_tip';
export const SHARE_TIP_TEXT = 'Share these events with the filters you picked.';
export const SHARE_TIP_DISMISS = 'Got it';
/** Where Share sits by the title: the tip is desktop-only. */
const TIP_QUERY = '(min-width: 1024px)';

/**
 * The menu's summary of what the link opens (Polina's design, LAB-3569): the view and the first applied filter, in dark
 * text, and a "+N" badge for the others. The first filter and its badge (or period) wrap as one. "+N" is for the eye; a
 * screen reader reads "and N more filters".
 */
function ShareSummary({ id, viewLabel, filterLabels }: { id: string; viewLabel: string; filterLabels: string[] }) {
  const [first, ...others] = filterLabels;
  const more = others.length;
  return (
    <p id={id} className={s.summary}>
      Opens the <span className={s.summaryKey}>{viewLabel}</span>
      {first === undefined ? (
        '.'
      ) : (
        <>
          , filtered to{' '}
          <span className={s.summaryTail}>
            <span className={s.summaryKey}>{first}</span>
            {more > 0 ? (
              <span className={s.more}>
                <span aria-hidden>+{more}</span>
                <span className={s.srOnly}> and {`${more} more ${more === 1 ? 'filter' : 'filters'}`}</span>
              </span>
            ) : (
              '.'
            )}
          </span>
        </>
      )}
    </p>
  );
}

function LinkIcon() {
  return (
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
}

/**
 * "Share" (LAB-3540 section 0.2), by the page's title (LAB-3750), an icon alone on phones (LAB-3823): one bordered
 * control, as Filters, that opens "Share this view", a line on what the link opens ("Opens the List view, filtered to …"), "Copy link" and "Embed on a website". On Base
 * UI's Menu, as the Home news share menu (`NewsShareMenu`), with the jobs ReferMenu's popover look. A press outside or
 * Escape closes it. "Copy link" uses the shared copy hook: it reads "Link copied" for 2 s and keeps the menu open.
 * "Embed on a website" closes it and opens the Embed dialog.
 *
 * The share tip points at Share once per visitor, the header Help callout's look and behaviour: while the page wants it
 * (`tipWanted`), the screen is 1024px or wider and the visitor has not dismissed it. "Got it", Escape
 * or opening the menu dismiss it for good; a press elsewhere leaves it. A narrower screen, or Share scrolled out of view
 * (LAB-3750), only hides it.
 */
export function ShareMenu({
  getLink,
  onEmbed,
  triggerRef,
  tipWanted = false,
  viewLabel,
  filterLabels,
  triggerClassName,
}: {
  getLink: () => string;
  onEmbed: () => void;
  /** Share itself: the page gives focus back to it when the Embed dialog closes. */
  triggerRef?: Ref<HTMLButtonElement>;
  /** The page's moment for the share tip: the visitor's first filter is on and nothing covers the page. */
  tipWanted?: boolean;
  /** The view on show, as the summary names it: "List view", "Schedule view", "Map view". */
  viewLabel: string;
  /** Every applied filter in the chips' order and words; the summary names the first and counts the rest. */
  filterLabels: string[];
  /** Share's own extra class (a calendar's page, LAB-3667). */
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const { state, copy } = useCopyToClipboard();
  const copied = state === 'copied';
  const copyLabel = copyStateLabel(state, 'Copy link', 'Link copied');
  const { open: tipUnseen, dismiss: dismissTipFlag } = useOneTimeCallout(SHARE_TIP_KEY);
  // Live: a resize or rotation below 1024px hides it without marking it seen, and back above it shows again.
  const wide = useMedia(TIP_QUERY, false);
  // By the title since LAB-3750, Share scrolls away: the tip waits until Share is on screen, and is not marked seen.
  const anchorRef = useRef<HTMLSpanElement>(null);
  const tipReady = tipWanted && wide && tipUnseen;
  const shareOnScreen = useIsOnScreen(anchorRef, tipReady);
  const tipOpen = tipReady && shareOnScreen;
  // Only a tip on screen is dismissed: opening Share with no tip writes no flag.
  const dismissTip = () => {
    if (tipOpen) dismissTipFlag();
  };
  // "Got it" hands focus back to Share, as the tip's button is about to unmount. The anchor span holds only Share.
  const dismissWithGotIt = () => {
    dismissTip();
    anchorRef.current?.querySelector('button')?.focus();
  };
  const tipId = useId();
  const summaryId = useId();
  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) dismissTip();
  };
  return (
    <Menu.Root modal={false} open={open} onOpenChange={onOpenChange}>
      <TooltipPrimitive.Provider delayDuration={0}>
        <TooltipPrimitive.Root open={tipOpen}>
          {/* A span, not the trigger via `asChild`, as in HelpMenu: `Menu.Trigger` already takes a ref and data
              attributes from base-ui. */}
          <TooltipPrimitive.Trigger asChild>
            <span ref={anchorRef} className={s.tipAnchor} aria-describedby={undefined}>
              <Menu.Trigger
                ref={triggerRef}
                className={clsx(page.filtersBtn, s.trigger, triggerClassName)}
                // On phones All Events hides the word.
                aria-label="Share"
                aria-describedby={tipOpen ? tipId : undefined}
              >
                <ShareIcon width={16} height={16} aria-hidden />
                <span className={page.shareLabel}>Share</span>
              </Menu.Trigger>
            </span>
          </TooltipPrimitive.Trigger>
          <TooltipPrimitive.Portal>
            <TooltipPrimitive.Content
              id={tipId}
              side="bottom"
              align="end"
              sideOffset={8}
              // Radix copies the children into a hidden role="tooltip" node; the label keeps "Got it" out of it.
              aria-label={SHARE_TIP_TEXT}
              className={clsx(tip.tp, tip['tp--highlight'], s.tip)}
              onEscapeKeyDown={dismissTip}
              onPointerDownOutside={(e) => e.preventDefault()}
            >
              <p className={s.tipText}>{SHARE_TIP_TEXT}</p>
              <button type="button" className={s.tipDismiss} onClick={dismissWithGotIt}>
                {SHARE_TIP_DISMISS}
              </button>
              <TooltipPrimitive.Arrow className={tip['tp__arrow--highlight']} width={14} height={7} />
            </TooltipPrimitive.Content>
          </TooltipPrimitive.Portal>
        </TooltipPrimitive.Root>
      </TooltipPrimitive.Provider>
      <Menu.Portal>
        <Menu.Positioner className={s.positioner} side="bottom" align="end" sideOffset={8}>
          <Menu.Popup className={s.popup} aria-describedby={summaryId}>
            <div className={s.title}>Share this view</div>
            <ShareSummary id={summaryId} viewLabel={viewLabel} filterLabels={filterLabels} />
            <Menu.Item
              className={clsx(s.item, copied && s.itemCopied)}
              closeOnClick={false}
              onClick={() => void copy(getLink())}
            >
              {copied ? <CheckIcon width={18} height={18} /> : <LinkIcon />}
              {copyLabel}
            </Menu.Item>
            <Menu.Item className={s.item} onClick={onEmbed}>
              <EmbedIcon />
              Embed on a website
            </Menu.Item>
            <CopyStatus state={state} label={copyLabel} />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
