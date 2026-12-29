import React, { PropsWithChildren } from 'react';

import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

import s from './HighlightsBar.module.scss';
import { clsx } from 'clsx';

const fade = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

interface Props extends PropsWithChildren {
  variant?: 'primary' | 'secondary' | 'plaa';
}

export const HighlightsBar = ({ children, variant = 'primary' }: Props) => {
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence>
      <motion.div
        initial={reduceMotion ? false : 'hidden'}
        animate="visible"
        exit="exit"
        variants={fade}
        transition={{ duration: reduceMotion ? 0 : 0.3 }}
        className={clsx(s.root, {
          [s.secondary]: variant === 'secondary',
          [s.plaa]: variant === 'plaa',
        })}
      >
        <motion.div
          transition={{
            delay: reduceMotion ? 0 : 0.5,
            duration: reduceMotion ? 0 : 0.5,
          }}
          className={s.wrapper}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          {children}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
