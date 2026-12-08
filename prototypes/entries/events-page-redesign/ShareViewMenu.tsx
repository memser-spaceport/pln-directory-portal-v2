'use client';

import clsx from 'clsx';
import { useEffect, useRef, useState } from 'react';

import { CheckIcon, ShareIcon } from '@/components/icons';
import { copyStateLabel, useCopyToClipboard } from '@/hooks/useCopyToClipboard';
// Production's ReferMenu popover (wrap / popover / title / item), as the prototypes' ShareMenu uses it.
import rs from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/components/ReferMenu/ReferMenu.module.scss';

import page from './EventsPageRedesignPrototype.module.scss';

/**
 * One Share button for the view (2026-12-04 review: "'Copy view link' isn't clear. One share button
 * that's clear and opens the 2 options: embed this view or share this view"). It replaces the
 * separate Copy view link and Embed buttons. Both options act on what's on screen: this view, this
 * tab and these filters. The copy uses production's copy hook (LAB-3480: one copied state).
 */
export function ShareViewMenu({ href, onEmbed }: { href: () => string; onEmbed: () => void }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { copy, state } = useCopyToClipboard();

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
        className={page.filtersBtn}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <ShareIcon width={16} height={16} />
        Share
      </button>
      {open && (
        <div className={rs.popover} role="menu">
          <p className={rs.popoverTitle}>Share this view</p>
          <button
            type="button"
            role="menuitem"
            className={clsx(rs.item, state === 'copied' && rs.itemCopied)}
            onClick={() => copy(href())}
            aria-live="polite"
          >
            {state === 'copied' ? <CheckIcon width={18} height={18} /> : <LinkGlyph />}
            {copyStateLabel(state, 'Copy link', 'Link copied')}
          </button>
          <button
            type="button"
            role="menuitem"
            className={rs.item}
            onClick={() => {
              setOpen(false);
              onEmbed();
            }}
          >
            <EmbedGlyph />
            Embed on a website
          </button>
        </div>
      )}
    </div>
  );
}

const LinkGlyph = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden>
    <path
      d="M8.5 11.5a3 3 0 0 0 4.24 0l2.3-2.3a3 3 0 1 0-4.24-4.24l-1.1 1.1M11.5 8.5a3 3 0 0 0-4.24 0l-2.3 2.3a3 3 0 1 0 4.24 4.24l1.1-1.1"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** "</>", the Embed dialog's mark. */
const EmbedGlyph = () => (
  <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden>
    <path
      d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5M9 3l-2 10"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
