'use client';

import clsx from 'clsx';

import { Button } from '@/components/common/Button';
import { CalendarBlankIcon } from '@/components/icons';

import s from './RequestTimeButton.module.scss';

interface Props {
  isRequested: boolean;
  onClick: () => void;
  className?: string;
}

export function RequestTimeButton(props: Props) {
  const { isRequested, onClick, className } = props;

  if (isRequested) {
    return (
      <span className={clsx(s.sent, className)} role="status">
        <span aria-hidden="true">✓</span>
        Time requested
      </span>
    );
  }

  return (
    <Button style="fill" variant="primary" size="xs" className={clsx(s.button, className)} onClick={onClick}>
      <CalendarBlankIcon className={s.icon} aria-hidden="true" />
      Request time
    </Button>
  );
}
