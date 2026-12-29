'use client';

import React, { PropsWithChildren, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion, type Transition } from 'framer-motion';

import s from './Drawer.module.scss';
import clsx from 'clsx';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  width?: number;
  fullScreen?: boolean;
  noBlur?: boolean;
  /**
   * The scrolling element.
   *
   * This container is what overflows, not the content inside it — the sticky
   * header and footer stick to it — so a caller that needs to reset the scroll
   * position has no way to reach it from its own children. Optional and inert
   * for everyone who doesn't ask.
   */
  containerRef?: React.Ref<HTMLDivElement>;
  closeOnOverlayClick?: boolean;
  /**
   * Fade and slide in on open (default). `false` shows it in place: for a drawer that replaces one already open, such
   * as the event drawer's previous / next (LAB-3361), so the step doesn't replay the entrance.
   */
  animateIn?: boolean;
  /**
   * How long the drawer and its overlay take to come in and to leave. Defaults to {@link DRAWER_TIMING}; the event
   * drawer asks for {@link DRAWER_QUICK_TIMING} (LAB-3649).
   */
  timing?: DrawerTiming;
  /** After the drawer has left (its exit has finished), e.g. to unmount a host that kept it mounted for the exit. */
  onExitComplete?: () => void;
  /**
   * While the drawer leaves, a click goes to the page under it (the event drawer, LAB-3649). Off by default: the
   * overlay keeps catching clicks until it has gone.
   */
  passThroughOnExit?: boolean;
}

/** The enter and exit transitions of the panel and its overlay, which share them. */
export interface DrawerTiming {
  enter: Transition;
  exit: Transition;
}

/** Every drawer's timing until LAB-3649's open question is settled: 300ms ease-out both ways. */
export const DRAWER_TIMING: DrawerTiming = {
  enter: { duration: 0.3, ease: 'easeOut' },
  exit: { duration: 0.3, ease: 'easeOut' },
};

/** Ease-out-quint: fast out of the gate, a long soft landing. */
const EASE_OUT_QUINT = [0.23, 1, 0.32, 1] as const;

/**
 * LAB-3649: in 250ms, out 200ms (leaving is quicker), on ease-out-quint. Only the event drawer uses it while Polina or
 * Anuj decide whether every drawer should: if so, make it the `timing` default below.
 */
export const DRAWER_QUICK_TIMING: DrawerTiming = {
  enter: { duration: 0.25, ease: EASE_OUT_QUINT },
  exit: { duration: 0.2, ease: EASE_OUT_QUINT },
};

/** Reduced motion: gone at once. */
const INSTANT: Transition = { duration: 0 };

export function Drawer(props: PropsWithChildren<DrawerProps>) {
  const {
    isOpen,
    onClose,
    children,
    width = 720,
    fullScreen,
    noBlur,
    containerRef,
    closeOnOverlayClick = true,
    animateIn = true,
    timing = DRAWER_TIMING,
    onExitComplete,
    passThroughOnExit = false,
  } = props;
  const [mounted, setMounted] = useState(false);
  const backdropRef = useRef<HTMLDivElement>(null);
  // Reduced motion (every drawer): it is there at once and gone at once, panel and overlay.
  const reduceMotion = useReducedMotion();
  const enter = animateIn && !reduceMotion;
  const exit = reduceMotion ? INSTANT : timing.exit;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // A click outside the panel: on the backdrop, or on the overlay itself.
  const handleOverlayClick = (e: React.MouseEvent) => {
    if (closeOnOverlayClick && (e.target === e.currentTarget || e.target === backdropRef.current)) {
      onClose();
    }
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence onExitComplete={onExitComplete}>
      {isOpen && (
        // The overlay holds the page's dim and the panel side by side: only the dim fades, so the panel is never
        // see-through while it slides (LAB-3649).
        <motion.div
          data-dialog-layer
          className={s.overlay}
          onClick={handleOverlayClick}
          exit={passThroughOnExit ? { pointerEvents: 'none', transition: exit } : undefined}
        >
          <motion.div
            ref={backdropRef}
            aria-hidden="true"
            className={clsx(s.backdrop, {
              [s.noBlur]: noBlur,
            })}
            initial={enter ? { opacity: 0 } : false}
            animate={{ opacity: 1, transition: timing.enter }}
            exit={{ opacity: 0, transition: exit }}
          />
          <motion.div
            ref={containerRef}
            className={`${s.container} ${fullScreen ? s.fullScreen : ''}`}
            style={fullScreen ? undefined : { width }}
            initial={enter ? (fullScreen ? { opacity: 0 } : { x: '100%' }) : false}
            animate={fullScreen ? { opacity: 1, transition: timing.enter } : { x: 0, transition: timing.enter }}
            exit={fullScreen ? { opacity: 0, transition: exit } : { x: '100%', transition: exit }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document?.body,
  );
}
