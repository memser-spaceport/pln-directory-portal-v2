'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import clsx from 'clsx';
import { useReducedMotion } from 'framer-motion';

import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { CloseIcon } from '@/components/icons';

// The same chrome as Reach out (`ReachOutModal`): Demo Day's card, close
// button, title and description, so the two dialogs of this feature match.
import rc from '@/components/page/demo-day/ActiveView/components/TeamsList/components/ReferCompanyModal/ReferCompanyModal.module.scss';

import s from './CandidatesAnnouncementModal.module.scss';

export type AnnouncementCloseMethod = 'not-now' | 'close-button' | 'escape-or-backdrop';

interface AnnouncementModalProps {
  isOpen: boolean;
  onClose: (method: AnnouncementCloseMethod) => void;
  /** Also tells this modal's layer apart from every other dialog: see `openDialogs`. */
  titleId: string;
  title: string;
  /** The picture band on top. */
  preview: ReactNode;
  /** The text under the title. */
  children: ReactNode;
  actionLabel: string;
  onAction: () => void;
  closeClassName?: string;
}

/** The card of a one-time announcement: a picture, a title, a text and two buttons (LAB-3729, LAB-3747). */
export function AnnouncementModal({
  isOpen,
  onClose,
  titleId,
  title,
  preview,
  children,
  actionLabel,
  onAction,
  closeClassName,
}: AnnouncementModalProps) {
  const reduceMotion = useReducedMotion();
  const card = useRef<HTMLDivElement | null>(null);
  const returnTo = useRef<Element | null>(null);

  const rememberFocus = useCallback(() => {
    const active = document.activeElement;
    if (active !== document.body && !card.current?.contains(active)) returnTo.current = active;
  }, []);

  // A layout effect, because `Modal` makes the page inert in a later one, and the browser then drops the focus to the
  // body. The body is never the place to go back to: strict mode runs this again after that drop.
  useLayoutEffect(() => {
    if (isOpen) rememberFocus();
  }, [isOpen, rememberFocus]);

  // The dialog opens by itself, so focus goes to the card and not to a button: a member who is typing must not press
  // one by accident. `Modal` renders its content one pass after it mounts, so the card takes focus when it attaches.
  const focusOnAttach = useCallback(
    (node: HTMLDivElement | null) => {
      card.current = node;
      if (!node) return;
      // On a second open the card attaches in the same commit, before the layout effect above.
      rememberFocus();
      node.focus({ preventScroll: true });
    },
    [rememberFocus],
  );

  // On close, back to where it was. `Modal` is a child, so its own cleanup has already ended the page's `inert`. Another
  // dialog may have made this one step aside: it has the focus then, and keeps it.
  useEffect(() => {
    if (!isOpen) return;
    return () => {
      const active = document.activeElement;
      const focusIsFree = !active || active === document.body || card.current?.contains(active);
      if (focusIsFree && returnTo.current instanceof HTMLElement) returnTo.current.focus({ preventScroll: true });
    };
  }, [isOpen]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => onClose('escape-or-backdrop')}
      lockScroll
      inertBackground
      instant={!!reduceMotion}
      ariaLabelledBy={titleId}
      className={s.frame}
    >
      <div ref={focusOnAttach} tabIndex={-1} className={clsx(rc.modal, s.card)}>
        <button
          type="button"
          className={clsx(rc.closeButton, s.close, closeClassName)}
          onClick={() => onClose('close-button')}
          aria-label="Close"
        >
          <CloseIcon />
        </button>

        {preview}

        <div className={s.body}>
          <Badge variant="brand" className={s.badge}>
            New
          </Badge>
          <h2 id={titleId} className={rc.title}>
            {title}
          </h2>
          {children}
        </div>

        <div className={clsx(rc.actions, s.actions)}>
          <Button style="border" variant="primary" className={s.action} onClick={() => onClose('not-now')}>
            Not now
          </Button>
          <Button style="fill" variant="primary" className={s.action} onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
