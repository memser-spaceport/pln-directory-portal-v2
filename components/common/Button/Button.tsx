import clsx from 'clsx';
import { HTMLAttributes, Ref } from 'react';

import s from './Button.module.scss';

// Full design system for button can be found here
// https://www.figma.com/design/ajJidFJgQCsS9nzXbq6upe/Design-System-%7C-Protocol-Labs?node-id=13053-5792&m=dev

export interface ButtonProps extends Omit<HTMLAttributes<HTMLButtonElement>, 'style'> {
  style?: 'fill' | 'border' | 'link';
  variant?: 'primary' | 'secondary' | 'neutral' | 'error' | 'success' | 'warning' | 'light';
  size?: 'xxs' | 'xs' | 's' | 'm' | 'l' | 'xl' | 'xxl';
  underline?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  ref?: Ref<HTMLButtonElement>;
}

/**
 * The classes of a Button, for a real link that must look like one (LAB-3481: a View job that leaves the page is an
 * `<a>`, so it keeps the browser's own new-tab, copy-link and modifier-click behavior).
 */
export function buttonClassName({
  size = 'm',
  style = 'fill',
  variant = 'primary',
  underline = false,
  className,
}: Pick<ButtonProps, 'size' | 'style' | 'variant' | 'underline' | 'className'>) {
  const styleClass = clsx({
    [s.fill]: style === 'fill',
    [s.border]: style === 'border',
    [s.link]: style === 'link',
  });

  const variantClass = clsx({
    [s.primary]: variant === 'primary',
    [s.secondary]: variant === 'secondary',
    [s.neutral]: variant === 'neutral',
    [s.error]: variant === 'error',
    [s.success]: variant === 'success',
    [s.warning]: variant === 'warning',
    [s.light]: variant === 'light',
  });

  const sizeClass = clsx({
    [s.xxs]: size === 'xxs',
    [s.xs]: size === 'xs',
    [s.small]: size === 's',
    [s.medium]: size === 'm',
    [s.large]: size === 'l',
    [s.xl]: size === 'xl',
    [s.xxl]: size === 'xxl',
  });

  const underlineClass = clsx({
    [s.underline]: underline && style === 'link',
  });

  return clsx(s.root, sizeClass, styleClass, variantClass, underlineClass, className);
}

export function Button(props: ButtonProps) {
  const { size, style, variant, underline, children, className, type = 'button', ...rest } = props;

  return (
    <button type={type} {...rest} className={buttonClassName({ size, style, variant, underline, className })}>
      {children}
    </button>
  );
}
