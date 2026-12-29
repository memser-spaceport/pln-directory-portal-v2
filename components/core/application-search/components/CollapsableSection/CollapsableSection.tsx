import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import React, { useState } from 'react';

import s from './CollapsableSection.module.scss';
import Image from 'next/image';

export const CollapsibleSection = ({
  title,
  children,
  disabled,
  initialOpen = false,
  forceOpen,
  hideControl,
}: {
  title?: string;
  children: React.ReactNode;
  disabled?: boolean;
  initialOpen: boolean;
  forceOpen?: boolean;
  hideControl?: boolean;
}) => {
  const [isOpen, setIsOpen] = useState(initialOpen);
  // Reduced motion (LAB-3673): the chevron turns and the panel opens and closes at once.
  const reduceMotion = useReducedMotion();

  return (
    <div className={s.root}>
      {!hideControl && (
        <button onClick={() => !forceOpen && setIsOpen((prev) => !prev)} className={s.button} disabled={disabled}>
          {title}
          {!forceOpen && (
            <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: reduceMotion ? 0 : 0.2 }}>
              <Image
                src="/icons/down-arrow-grey.svg"
                alt="Toggle"
                width={14}
                height={14}
                style={{ pointerEvents: 'none' }}
              />
            </motion.span>
          )}
        </button>
      )}

      <AnimatePresence initial={false}>
        {(isOpen || forceOpen) && (
          <motion.div
            initial="collapsed"
            animate="open"
            exit="collapsed"
            variants={{
              open: { height: 'auto', opacity: 1 },
              collapsed: { height: 0, opacity: 0 },
            }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.3, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
