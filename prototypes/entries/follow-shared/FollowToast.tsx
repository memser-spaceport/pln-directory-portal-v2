'use client';

import type { ReactNode } from 'react';
import { SuccessCircleIcon } from '@/components/icons';

import s from './FollowToast.module.scss';

/**
 * Green success notification shown after following. Fixed, bottom-center,
 * auto-dismissed by the parent (which controls whether it's rendered).
 * `action` adds a text button at the end (events: Show, which scrolls to Your calendars).
 */
export function FollowToast({
  children,
  action,
}: {
  children: ReactNode;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className={s.toast} role="status">
      <SuccessCircleIcon className={s.icon} width={18} height={18} />
      <span className={s.text}>{children}</span>
      {action && (
        <button type="button" className={s.action} onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
}
