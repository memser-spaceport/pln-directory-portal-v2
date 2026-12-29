'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/common/Button';
import btn from '@/components/common/Button/Button.module.scss';
import { CaretLeftIcon, CaretRightIcon, CheckIcon, CloseIcon } from '@/components/icons';

import { ChainIcon } from './EventSummary';
import e from './EventDrawer.module.scss';

export interface DrawerToolbarProps {
  /** The event on show; without one (loading, failed, missing) the toolbar has Close only. */
  eventUid: string | null;
  /** The event's edit page, for its submitter and a directory admin. Nobody else gets the "Edit" link. */
  editHref?: string;
  prev: string | null;
  next: string | null;
  /** Previous / next show only when the drawer was opened from a list of more than one event, on the event itself. */
  showStepper: boolean;
  /** `keyboard`: pressed with Enter or Space, so the step is instant (LAB-3649). */
  onNavigate: (uid: string, direction: 'previous' | 'next', keyboard: boolean) => void;
  onClose: () => void;
  onCopied?: () => void;
  /**
   * Asked once, when the toolbar mounts (LAB-3673): which button takes focus after a keyboard step. A missing or
   * disabled previous / next gives it to Close. Focus the member has already put somewhere else is left there.
   */
  focusOnMount?: () => 'previous' | 'next' | 'close' | null;
}

/** The address Copy link puts on the clipboard: All Events with this event's drawer open. */
export const eventShareUrl = (uid: string) => `${window.location.origin}/events/all?event=${encodeURIComponent(uid)}`;

/**
 * The drawer's toolbar, pinned at the top (LAB-3361, the prototype's `Toolbar`, Luma's side peek): Copy link on the
 * left; previous / next through the list the drawer was opened from, a rule, and close on the right. On phones Copy
 * link is its icon only. The toolbar has no link to the PL events app (LAB-3420): the event data will move here soon.
 */
export function DrawerToolbar({
  eventUid,
  editHref,
  prev,
  next,
  showStepper,
  onNavigate,
  onClose,
  onCopied,
  focusOnMount,
}: DrawerToolbarProps) {
  const [copied, setCopied] = useState(false);
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // The step's button went with the last drawer, so focus is on the page: bring it back into this one.
  useEffect(() => {
    const target = focusOnMount?.();
    if (!target) return;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    const step = target === 'previous' ? prevRef.current : target === 'next' ? nextRef.current : null;
    (step && !step.disabled ? step : closeRef.current)?.focus();
  }, [focusOnMount]);
  // The toolbar mounts afresh with each event (the drawer keys its body by event), so "Copied" never carries over.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    if (!eventUid) return;
    try {
      await navigator.clipboard.writeText(eventShareUrl(eventUid));
    } catch {
      // The clipboard can be refused (insecure origin, permissions); the label still confirms the press.
    }
    setCopied(true);
    onCopied?.();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={e.toolbar} data-testid="event-drawer-toolbar">
      <div className={e.toolbarGroup}>
        {eventUid && (
          <Button
            type="button"
            style="border"
            variant="neutral"
            size="xs"
            className={e.btn}
            onClick={copy}
            aria-label={copied ? 'Link copied' : 'Copy link'}
          >
            {copied ? <CheckIcon width={14} height={14} /> : <ChainIcon size={14} />}
            <span className={e.btnLabelWide}>{copied ? 'Copied' : 'Copy link'}</span>
          </Button>
        )}
        {eventUid && editHref && (
          <Link href={editHref} className={clsx(btn.root, btn.xs, btn.border, btn.neutral, e.btn)}>
            Edit
          </Link>
        )}
      </div>
      <div className={e.toolbarGroup}>
        {showStepper && (
          <>
            <button
              ref={prevRef}
              type="button"
              className={e.iconBtn}
              onClick={(ev) => prev && onNavigate(prev, 'previous', ev.detail === 0)}
              disabled={!prev}
              aria-label="Previous event"
            >
              <CaretLeftIcon width={16} height={16} />
            </button>
            <button
              ref={nextRef}
              type="button"
              className={e.iconBtn}
              onClick={(ev) => next && onNavigate(next, 'next', ev.detail === 0)}
              disabled={!next}
              aria-label="Next event"
            >
              <CaretRightIcon width={16} height={16} />
            </button>
            <span className={e.toolbarRule} aria-hidden />
          </>
        )}
        <button ref={closeRef} type="button" className={e.iconBtn} onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>
      </div>
    </div>
  );
}
