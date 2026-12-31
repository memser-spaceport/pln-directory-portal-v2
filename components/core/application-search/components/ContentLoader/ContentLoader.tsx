import React from 'react';

import { onDemand } from '@/utils/onDemand';

import s from './ContentLoader.module.scss';

/** The animation and its player are a chunk of their own (LAB-3835). A search field preloads them when it gets focus. */
const animation = onDemand(() => import('./LoaderAnimation').then((m) => m.LoaderAnimation));

export const preloadContentLoader = animation.preload;

export const ContentLoader = () => {
  const ready = animation.useReady(true);

  return (
    <div className={s.root}>
      <div className={s.animation}>{ready && <animation.Component />}</div>
    </div>
  );
};
