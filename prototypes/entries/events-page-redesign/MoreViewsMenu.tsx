'use client';

import clsx from 'clsx';
import { useEffect, useRef, useState, type ReactNode } from 'react';

// Production's ReferMenu popover, as ShareViewMenu uses it.
import rs from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/components/ReferMenu/ReferMenu.module.scss';

import s from './EventsPageRedesignPrototype.module.scss';

/**
 * Map under More (2026-12-08 sync, "you might even hide the map view under More, and only show
 * people the map view if they click through", to compare against Map in the switch). The map
 * earns its keep inside one city during a conference week; across the world it is mostly a brand
 * picture, so it steps out of the switch into a "⋯" segment at its end. While Map is the open
 * view, the switch shows it as a tab, so the current view is never hidden behind a menu.
 */
export function MoreViewsMenu({ items }: { items: { label: string; icon: ReactNode; onPick: () => void }[] }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={rs.wrap} ref={wrapRef}>
      <button
        type="button"
        className={clsx(s.viewBtn, s.moreViewsBtn)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="More views"
        title="More views"
        onClick={() => setOpen((v) => !v)}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          <circle cx="3.5" cy="8" r="1.25" />
          <circle cx="8" cy="8" r="1.25" />
          <circle cx="12.5" cy="8" r="1.25" />
        </svg>
      </button>
      {open && (
        <div className={rs.popover} role="menu">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className={rs.item}
              onClick={() => {
                setOpen(false);
                item.onPick();
              }}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
