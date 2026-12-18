'use client';

import React from 'react';

import { PillSwitch } from '@/components/ui/PillSwitch/PillSwitch';

import s from './ViewSwitch.module.scss';

export type UpdatesView = 'all' | 'unread' | 'read';

type Props = {
  view: UpdatesView;
  unreadCount: number;
  onChange: (next: UpdatesView) => void;
};

const OPTIONS: Array<{ value: UpdatesView; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'read', label: 'Read' },
];

/**
 * All / Unread / Read, transcribed from the notifications-hub prototype's
 * ViewSwitch. Read notifications become reachable without scrolling the
 * merged list, and a bulk mark-as-read stops feeling destructive — everything
 * it touched is one segment away. The white pill slides to the view pressed
 * (`PillSwitch`, LAB-3481).
 */
export function ViewSwitch({ view, unreadCount, onChange }: Props) {
  return (
    <PillSwitch
      kind="tabs"
      label="Filter updates"
      options={OPTIONS.map((opt) => ({
        value: opt.value,
        label: (
          <>
            {opt.label}
            {opt.value === 'unread' && unreadCount > 0 && <span className={s.segmentCount}>{unreadCount}</span>}
          </>
        ),
      }))}
      value={view}
      onChange={onChange}
      className={s.segmented}
      optionClassName={s.segmentedBtn}
      pillClassName={s.pill}
    />
  );
}

/** Shared filter, so the panel and the full page never diverge. An absent
 *  isRead counts as unread — the same reading the unread dot gives it. */
export function applyView<T extends { isRead?: boolean }>(items: T[], view: UpdatesView): T[] {
  if (view === 'unread') return items.filter((n) => !n.isRead);
  if (view === 'read') return items.filter((n) => n.isRead);
  return items;
}
