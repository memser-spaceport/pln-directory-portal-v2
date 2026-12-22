'use client';

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import clsx from 'clsx';
import { useReducedMotion } from 'framer-motion';

import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { CloseIcon } from '@/components/icons';

// The same chrome as Reach out (`ReachOutModal`): Demo Day's card, close
// button, title and description, so the two dialogs of this feature match.
import rc from '@/components/page/demo-day/ActiveView/components/TeamsList/components/ReferCompanyModal/ReferCompanyModal.module.scss';

import { ANNOUNCEMENT_TITLE_ID } from './openDialogs';
import { PREVIEW_PEOPLE } from './previewPeople';
import s from './CandidatesAnnouncementModal.module.scss';

/** The Candidates launch announcement (LAB-3729), ported from the job-board prototype. */
export function CandidatesAnnouncementModal({
  isOpen,
  onClose,
  onBrowse,
}: {
  isOpen: boolean;
  onClose: () => void;
  onBrowse: () => void;
}) {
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
      onClose={onClose}
      lockScroll
      inertBackground
      instant={!!reduceMotion}
      ariaLabelledBy={ANNOUNCEMENT_TITLE_ID}
      className={s.frame}
    >
      <div ref={focusOnAttach} tabIndex={-1} className={clsx(rc.modal, s.card)}>
        <button type="button" className={clsx(rc.closeButton, s.close)} onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>

        <div className={s.preview} aria-hidden="true">
          <ul className={s.rows}>
            {PREVIEW_PEOPLE.map((person) => (
              <li key={person.name} className={s.row}>
                <img className={s.avatar} src={person.photo} alt="" width={32} height={32} />
                <span className={s.who}>
                  <span className={s.name}>{person.name}</span>
                  <span className={s.meta}>
                    {person.title} · {person.location}
                  </span>
                </span>
                <Badge className={s.cv}>CV</Badge>
              </li>
            ))}
          </ul>
        </div>

        <div className={s.body}>
          <Badge variant="brand" className={s.badge}>
            New
          </Badge>
          <h2 id={ANNOUNCEMENT_TITLE_ID} className={rc.title}>
            Find candidates for your roles
          </h2>
          <p className={rc.desc}>
            The Job Board has a new Candidates page. It lists job seekers from outside the PL network. Each person
            created a job profile and is open to hearing from network teams. You can filter by your open roles, read
            their CVs and reach out with one message.
          </p>
        </div>

        <div className={clsx(rc.actions, s.actions)}>
          <Button style="border" variant="primary" className={s.action} onClick={onClose}>
            Not now
          </Button>
          <Button style="fill" variant="primary" className={s.action} onClick={onBrowse}>
            Browse candidates
          </Button>
        </div>
      </div>
    </Modal>
  );
}
