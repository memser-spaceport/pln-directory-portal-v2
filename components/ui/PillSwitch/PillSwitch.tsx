'use client';

import clsx from 'clsx';
import { motion, useReducedMotion } from 'framer-motion';
import { type ReactNode, useId } from 'react';

import { TAB_INDICATOR_SLIDE } from '@/components/common/Tabs/indicatorMotion';

import s from './PillSwitch.module.scss';

/** Reduced motion: the pill jumps to the option pressed. */
const PILL_JUMP = { duration: 0 } as const;

export type PillSwitchOption<T extends string> = {
  value: T;
  label: ReactNode;
  /** The option can't be pressed; the selected one keeps its pill. */
  disabled?: boolean;
};

/**
 * A segmented switch whose active background is one pill that slides to the option pressed (LAB-3648): All Events'
 * view switch and the Event contributors' People | Teams. The pill slides like `common/Tabs`' indicator, in 200ms
 * ease-in-out (`TAB_INDICATOR_SLIDE`, LAB-3481); with reduced motion it jumps. Each switch has its own pill (`useId`), so two switches on a page never trade one.
 *
 * `kind` keeps each switch's semantics: `tabs` is a tablist of tabs (`aria-selected`), `toggle` a group of buttons
 * (`aria-pressed`). Every press calls `onChange`, the selected option's too; the caller decides what that does.
 *
 * The pill need not fill the option: All Events' Live & upcoming | Past draws it as the line tabs' 2px underline
 * (LAB-3649).
 */
export function PillSwitch<T extends string>({
  kind,
  label,
  labelledBy,
  options,
  value,
  onChange,
  className,
  optionClassName,
  activeOptionClassName,
  pillClassName,
}: {
  kind: 'tabs' | 'toggle';
  /** The switch's accessible name. */
  label?: string;
  /** The id of the visible element that names the switch, in place of `label`. */
  labelledBy?: string;
  options: PillSwitchOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** The track. */
  className?: string;
  optionClassName?: string;
  /** The selected option (its label's colour); the pill paints its background. */
  activeOptionClassName?: string;
  /** The pill's look: background, shadow. Its corners follow the option's. */
  pillClassName?: string;
}) {
  const reduceMotion = useReducedMotion();
  const layoutId = `pill-switch-${useId()}`;

  return (
    <div
      className={clsx(s.track, className)}
      role={kind === 'tabs' ? 'tablist' : 'group'}
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            {...(kind === 'tabs' ? { role: 'tab', 'aria-selected': active } : { 'aria-pressed': active })}
            className={clsx(optionClassName, s.option, active && activeOptionClassName)}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                layoutDependency={value}
                className={clsx(s.pill, pillClassName)}
                transition={reduceMotion ? PILL_JUMP : TAB_INDICATOR_SLIDE}
                aria-hidden
              />
            )}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
