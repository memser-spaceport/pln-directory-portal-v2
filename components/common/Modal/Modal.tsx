'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import s from './Modal.module.scss';
import clsx from 'clsx';

import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';

/** Matches the `transition` on the overlay and container below. */
const EXIT_ANIMATION_MS = 200;

/** How many open modals hold each background element inert. */
const inertHolds = new WeakMap<HTMLElement, number>();

interface ModalProps {
  isOpen: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  overlayClassname?: string;
  overlayStyle?: React.CSSProperties;
  className?: string;
  /** Opt-in dialog semantics: renders role="dialog" + aria-modal on the container,
   *  labelled by the given element id. Pair with `inertBackground` — aria-modal
   *  promises containment that roles alone don't deliver. */
  ariaLabelledBy?: string;
  /** Opt-in: hide body overflow while open, restoring the previous inline value. */
  lockScroll?: boolean;
  /** Opt-in: set `inert` on the modal's body-level siblings while open, so Tab and
   *  screen readers can't reach the background page (WAI-ARIA APG containment). */
  inertBackground?: boolean;
  /** Skip the scale-in. The news story dialog uses this. */
  instant?: boolean;
}

export const Modal: React.FC<ModalProps> = (props) => {
  const {
    isOpen,
    onClose,
    children,
    closeOnBackdropClick = true,
    closeOnEscape = true,
    overlayClassname,
    overlayStyle,
    className,
    ariaLabelledBy,
    lockScroll = false,
    inertBackground = false,
    instant = false,
  } = props;
  const [mounted, setMounted] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  /**
   * Whether the overlay is still on screen playing its exit animation.
   *
   * `AnimatePresence` is supposed to unmount the overlay once that animation
   * finishes. With framer-motion 12.16 on React 19 it does not: the overlay
   * animates to `opacity: 0` and then *stays* — a fixed, full-viewport,
   * `pointer-events: auto` layer at z-index 9999. Every click on the page behind
   * a closed dialog lands on it, and the dialog's contents stay in the
   * accessibility tree. Neither `onExitComplete` nor the overlay's own
   * `onAnimationComplete` ever fires, so there is nothing to hook: the portal is
   * torn down here instead, on a timer of our own.
   *
   * A modal its parent renders conditionally never showed this, because
   * unmounting the component takes the portal with it. One mounted permanently
   * — the AI Search dialog — leaves the page dead after the first close.
   */
  const [lingering, setLingering] = useState(false);
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    /* Adjusted during render rather than in an effect, so the closing render is
       already the lingering one — a frame of `null` in between would take the
       exit animation away entirely. */
    setWasOpen(isOpen);
    setLingering(!isOpen);
  }

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!lingering) return;
    /* Comfortably past the 0.2s exit above; reopening inside the window clears
       the timer through this cleanup. */
    const id = setTimeout(() => setLingering(false), EXIT_ANIMATION_MS + 50);
    return () => clearTimeout(id);
  }, [lingering]);

  // One shared, counted lock on body (the page's scroll container): stacked
  // modals may close in any order, and the page scrolls again only after the
  // last one closes.
  useBodyScrollLock(isOpen && lockScroll);

  useEffect(() => {
    if (!isOpen || !inertBackground) return;
    // The portal renders the overlay as a direct child of <body>; everything
    // else at that level is background. Only touch elements we actually flip,
    // so stacked dialogs / already-inert nodes are left alone on cleanup.
    const overlay = overlayRef.current;
    const flipped: HTMLElement[] = [];
    for (const el of Array.from(document.body.children)) {
      if (!(el instanceof HTMLElement)) continue;
      if (el === overlay || el.contains(overlay)) continue;
      const holds = inertHolds.get(el) ?? 0;
      if (el.inert && holds === 0) continue;
      inertHolds.set(el, holds + 1);
      el.inert = true;
      flipped.push(el);
    }
    return () => {
      for (const el of flipped) {
        const holds = (inertHolds.get(el) ?? 1) - 1;
        inertHolds.set(el, holds);
        if (holds === 0) el.inert = false;
      }
    };
  }, [isOpen, inertBackground]);

  useEffect(() => {
    if (!isOpen || !closeOnEscape || !onClose) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      onClose();
    };
    document.addEventListener('keydown', handleEscape, true);
    return () => document.removeEventListener('keydown', handleEscape, true);
  }, [isOpen, onClose, closeOnEscape]);

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (closeOnBackdropClick && e.target === e.currentTarget && onClose) {
      onClose();
    }
  };

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={overlayRef}
          data-modal
          className={clsx(s.overlay, overlayClassname)}
          style={overlayStyle}
          initial={instant ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: instant ? 0 : 0.2 }}
          onClick={handleOverlayClick}
        >
          <motion.div
            className={clsx(s.modalContainer, className)}
            role={ariaLabelledBy ? 'dialog' : undefined}
            aria-modal={ariaLabelledBy ? true : undefined}
            aria-labelledby={ariaLabelledBy}
            initial={instant ? false : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={instant ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
            transition={{ duration: instant ? 0 : 0.2 }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  // Only render portal on client side, and only while there is something to show.
  if (!mounted || (!isOpen && !lingering)) {
    return null;
  }

  return createPortal(modalContent, document.body);
};
