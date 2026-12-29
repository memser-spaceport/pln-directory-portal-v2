import clsx from 'clsx';
import type { ReactNode } from 'react';

import s from './TextSwap.module.scss';

/**
 * LAB-3481: the labels of one control share one grid cell, so the control is always as wide as its longest label and
 * nothing beside it moves when the label changes. The new label slides in over 220ms: to a later label it slides up,
 * to an earlier one it slides down. With reduced motion the labels fade.
 *
 * Only the active label is text in the DOM. The others are drawn from `data-text` by CSS and are hidden from
 * assistive technology, so the control's name and text content stay the active label. `icons[i]`, when given, sits
 * before label i inside the same cell, so a label with an icon also counts its icon in the width.
 */
export function TextSwap({
  labels,
  active,
  icons,
  className,
}: {
  labels: string[];
  active: number;
  icons?: ReadonlyArray<ReactNode | undefined>;
  className?: string;
}) {
  return (
    <span className={clsx(s.root, className)}>
      {labels.map((label, i) => {
        const icon = icons?.[i];
        if (i === active) {
          return (
            <span key={label} className={clsx(s.label, icon && s.withIcon)} data-pos="active">
              {icon && (
                <span className={s.icon} aria-hidden="true">
                  {icon}
                </span>
              )}
              {label}
            </span>
          );
        }
        const pos = i < active ? 'before' : 'after';
        return icon ? (
          <span key={label} className={clsx(s.label, s.withIcon)} data-pos={pos} aria-hidden="true">
            <span className={s.icon}>{icon}</span>
            <span data-text={label} />
          </span>
        ) : (
          <span key={label} className={s.label} data-pos={pos} data-text={label} aria-hidden="true" />
        );
      })}
    </span>
  );
}
