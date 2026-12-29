import { CSSProperties } from 'react';
import { clsx } from 'clsx';

import s from './Skeleton.module.scss';

/** The one shimmer of the page skeletons (LAB-3658). Put it last inside a `surface` or a `Bone`. */
export function Sweep() {
  return <span className={s.sweep} aria-hidden="true" data-skeleton-sweep="" />;
}

interface BoneProps {
  className?: string;
  style?: CSSProperties;
  width?: number | string;
  height?: number | string;
  shape?: 'round' | 'pill';
  /** A bone on the page background, outside any white surface, carries its own sweep. */
  sweep?: boolean;
}

/** A grey placeholder for one thing on the page: an avatar, a line of text, a tag, a control. */
export function Bone({ className, style, width, height, shape, sweep }: BoneProps) {
  return (
    <span
      className={clsx(s.bone, shape === 'round' && s.round, shape === 'pill' && s.pill, className)}
      style={{ width, height, ...style }}
    >
      {sweep && <Sweep />}
    </span>
  );
}

/** The class for a white card or panel whose bones share one sweep. */
export const skeletonSurface = s.surface;
