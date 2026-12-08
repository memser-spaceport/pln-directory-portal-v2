import clsx from 'clsx';

import s from './FocusDot.module.scss';

/** A focus area's colour as a dot: the pill row's key, the tags, the map's rows and pins (LAB-3540). */
export function FocusDot({ color, className }: { color: string; className?: string }) {
  return <span className={clsx(s.dot, className)} style={{ background: color }} aria-hidden data-focus-dot={color} />;
}
