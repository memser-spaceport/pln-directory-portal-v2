'use client';

import clsx from 'clsx';
import Link from 'next/link';

import { Button } from '@/components/common/Button';
import btn from '@/components/common/Button/Button.module.scss';
import { CaretLeftIcon, CaretRightIcon, CheckIcon, CloseIcon } from '@/components/icons';
import { CopyStatus } from '@/components/ui/CopyStatus';
import { copyStateLabel, useCopyToClipboard } from '@/hooks/useCopyToClipboard';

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
  onNavigate: (uid: string, direction: 'previous' | 'next') => void;
  onClose: () => void;
  /** Runs after the clipboard took the link. A refused copy shows "Copy failed" and does not call it. */
  onCopied?: () => void;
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
}: DrawerToolbarProps) {
  // LAB-3480: the shared copied state (2 s). The toolbar mounts afresh with each event (the drawer keys its body by
  // event), so "Copied" never carries over.
  const { state: copyState, copy: copyText } = useCopyToClipboard();
  const copied = copyState === 'copied';

  const copy = async () => {
    if (!eventUid) return;
    if ((await copyText(eventShareUrl(eventUid))) === 'copied') onCopied?.();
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
            aria-label={copyStateLabel(copyState, 'Copy link', 'Link copied')}
          >
            {copied ? <CheckIcon width={14} height={14} /> : <ChainIcon size={14} />}
            <span className={e.btnLabelWide}>{copyStateLabel(copyState, 'Copy link')}</span>
          </Button>
        )}
        {eventUid && <CopyStatus state={copyState} label={copyStateLabel(copyState, 'Copy link', 'Link copied')} />}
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
              type="button"
              className={e.iconBtn}
              onClick={() => prev && onNavigate(prev, 'previous')}
              disabled={!prev}
              aria-label="Previous event"
            >
              <CaretLeftIcon width={16} height={16} />
            </button>
            <button
              type="button"
              className={e.iconBtn}
              onClick={() => next && onNavigate(next, 'next')}
              disabled={!next}
              aria-label="Next event"
            >
              <CaretRightIcon width={16} height={16} />
            </button>
            <span className={e.toolbarRule} aria-hidden />
          </>
        )}
        <button type="button" className={e.iconBtn} onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>
      </div>
    </div>
  );
}
