'use client';

import React from 'react';
import clsx from 'clsx';
import { initials } from './mocks';
import s from './ResearcherRegistry.module.scss';

type Props = {
  name: string;
  photo?: string;
  /** small 32 · card 48 · large 64. The hero sizes its own. */
  size?: 'small' | 'card' | 'large';
  className?: string;
};

/** One way to draw a person on this page: their photo, or their initials when there is none. */
export const PersonAvatar = ({ name, photo, size = 'card', className }: Props) => (
  <span
    className={clsx(
      { [s.avatarSmall]: size === 'small', [s.avatar]: size === 'card', [s.avatarLarge]: size === 'large' },
      photo && s.avatarPhoto,
      className,
    )}
    aria-hidden
  >
    {photo ? <img src={photo} alt="" loading="lazy" /> : initials(name)}
  </span>
);
