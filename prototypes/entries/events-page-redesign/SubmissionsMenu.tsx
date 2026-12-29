'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';

import btn from '@/components/common/Button/Button.module.scss';
import { ChevronDownIcon } from '@/components/icons';
// Production's ReferMenu popover, as ShareViewMenu uses it.
import rs from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/components/ReferMenu/ReferMenu.module.scss';

import s from './EventsPageRedesignPrototype.module.scss';

/**
 * "Submissions" (2026-12-29, "combine them into Submissions and make it as dropdown"): one filled
 * button for Submit an event and My submissions. It takes Submit an event's seat in the sticky bars
 * and replaces the header's My Submissions link. The chevron says it opens a menu.
 */
export function SubmissionsMenu({
  submitHref,
  mineHref,
  className,
}: {
  submitHref: string;
  mineHref: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const onMenuKey = (e: ReactKeyboardEvent) => {
    if (e.key === 'Tab') setOpen(false);
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const step = e.key === 'ArrowDown' ? 1 : -1;
    const at = items.indexOf(document.activeElement as HTMLElement);
    items[(at + step + items.length) % items.length]?.focus();
  };

  return (
    <div className={rs.wrap} ref={wrapRef}>
      <button
        ref={triggerRef}
        type="button"
        className={clsx(btn.root, btn.small, btn.fill, btn.primary, s.btn, className)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Submissions"
        onClick={() => setOpen((v) => !v)}
      >
        <span className={s.submissionsLabel}>Submissions</span>
        <PlusGlyph className={s.submissionsPlus} />
        <ChevronDownIcon width={14} height={14} aria-hidden className={s.submissionsChevron} />
      </button>
      {open && (
        <div className={clsx(rs.popover, s.submissionsPopover)} role="menu" ref={menuRef} onKeyDown={onMenuKey}>
          <a
            href={submitHref}
            target="_blank"
            rel="noreferrer"
            role="menuitem"
            className={rs.item}
            onClick={() => setOpen(false)}
          >
            <PlusGlyph />
            Submit an event
          </a>
          <Link href={mineHref} role="menuitem" className={rs.item} onClick={() => setOpen(false)}>
            <ListGlyph />
            My submissions
          </Link>
        </div>
      )}
    </div>
  );
}

/** Submit a Deal's bare plus (no circle). */
const PlusGlyph = ({ className }: { className?: string }) => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden className={className}>
    <path d="M9 3.75V14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M3.75 9H14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const ListGlyph = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
    <path
      d="M6.75 5h7.5M6.75 9h7.5M6.75 13h7.5M3.75 5h.01M3.75 9h.01M3.75 13h.01"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);
