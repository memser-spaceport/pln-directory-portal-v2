'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import s from './Modal.module.scss';
import clsx from 'clsx';

/** Matches the `transition` on the overlay and container below. */
const EXIT_ANIMATION_MS = 200;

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

  useEffect(() => {
    if (!isOpen || !lockScroll) return;
    // body is the page's scroll container (html and body are 100dvh tall; see
    // app/globals.scss), so the lock hides overflow on body. Hiding html's
    // overflow would not stop the page scrolling, and a gutter on html would
    // add a second strip next to body's. `scrollbar-gutter: stable` on body
    // keeps the gutter reserved while overflow is hidden, so layout doesn't
    // change at all — including centered max-width containers, which
    // body-padding compensation would still nudge by half the scrollbar width
    // (padding narrows the content box they re-center in). Both writes land in
    // one synchronous effect, so the scrollbar and its gutter swap in the same
    // style recalc.
    const body = document.body;
    const previousOverflow = body.style.overflow;
    const previousGutter = body.style.scrollbarGutter;
    const previousPaddingRight = body.style.paddingRight;
    const supportsGutter = typeof CSS !== 'undefined' && CSS.supports?.('scrollbar-gutter: stable');
    if (supportsGutter) {
      body.style.scrollbarGutter = 'stable';
    } else {
      // Fallback (pre-2024 Safari): pad the body by its scrollbar's width.
      // No-op with overlay scrollbars (measured width is 0).
      const computed = getComputedStyle(body);
      const borders = (parseFloat(computed.borderLeftWidth) || 0) + (parseFloat(computed.borderRightWidth) || 0);
      const scrollbarWidth = body.offsetWidth - body.clientWidth - borders;
      if (scrollbarWidth > 0) {
        const computedPaddingRight = parseFloat(computed.paddingRight) || 0;
        body.style.paddingRight = `${computedPaddingRight + scrollbarWidth}px`;
      }
    }
    body.style.overflow = 'hidden';
    return () => {
      body.style.overflow = previousOverflow;
      body.style.scrollbarGutter = previousGutter;
      body.style.paddingRight = previousPaddingRight;
    };
  }, [isOpen, lockScroll]);

  useEffect(() => {
    if (!isOpen || !inertBackground) return;
    // The portal renders the overlay as a direct child of <body>; everything
    // else at that level is background. Only touch elements we actually flip,
    // so stacked dialogs / already-inert nodes are left alone on cleanup.
    const overlay = overlayRef.current;
    const flipped: HTMLElement[] = [];
    for (const el of Array.from(document.body.children)) {
      if (!(el instanceof HTMLElement)) continue;
      if (el === overlay || el.contains(overlay) || el.inert) continue;
      el.inert = true;
      flipped.push(el);
    }
    return () => {
      for (const el of flipped) el.inert = false;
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
