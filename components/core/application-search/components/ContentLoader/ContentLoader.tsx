import React from 'react';
import Lottie from 'lottie-react';
import { useReducedMotion } from 'framer-motion';

import loader from './loader.json';

import s from './ContentLoader.module.scss';

export const ContentLoader = () => {
  // Reduced motion (LAB-3673): the first frame, standing still.
  const reduceMotion = useReducedMotion();
  return (
    <div className={s.root}>
      <Lottie
        animationData={loader}
        autoplay={!reduceMotion}
        style={{ width: '75%', height: '75%', maxHeight: 300, maxWidth: 300 }}
      />
    </div>
  );
};
