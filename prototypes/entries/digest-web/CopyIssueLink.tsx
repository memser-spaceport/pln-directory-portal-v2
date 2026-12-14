'use client';

import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/common/Button';
import { CheckIcon } from '@/components/icons';

import s from './CopyIssueLink.module.scss';

/**
 * Sharing the digest is copying its link: one press, no menu (no LinkedIn / X).
 * It copies the issue's public URL, production's `/digest?issue=<issue>` that anyone
 * can open, never the reader's email link (`/digest?t=<token>`) and never a story link.
 * DS Button, xxs bordered neutral: the dateline's size, and grey because nothing on
 * the page is waiting on it. The label turns to "Link copied" for a moment.
 */
export function CopyIssueLink({ issueId }: { issueId: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    const url = new URL(`/digest?issue=${encodeURIComponent(issueId)}`, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // The clipboard can be blocked in a preview frame. Show the state anyway.
    }
    if (timer.current) clearTimeout(timer.current);
    setCopied(true);
    timer.current = setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Button size="xxs" style="border" variant="neutral" className={s.button} onClick={copy} aria-live="polite">
      {copied ? <CheckIcon width={12} height={12} /> : <LinkIcon />}
      {copied ? 'Link copied' : 'Copy link'}
    </Button>
  );
}

// The Share menu's own link glyph (newsfeed-v0/ShareMenu), at the button's 14px.
const LinkIcon = () => (
  <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden>
    <path
      d="M8.5 11.5a3 3 0 0 0 4.24 0l2.3-2.3a3 3 0 1 0-4.24-4.24l-1.1 1.1M11.5 8.5a3 3 0 0 0-4.24 0l-2.3 2.3a3 3 0 1 0 4.24 4.24l1.1-1.1"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
