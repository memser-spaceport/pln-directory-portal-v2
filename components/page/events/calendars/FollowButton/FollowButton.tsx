'use client';

import clsx from 'clsx';
import type { MouseEvent } from 'react';

import { Button } from '@/components/common/Button';

import s from './FollowButton.module.scss';

/**
 * Subscribe / Subscribed (LAB-3705; "follow" in code and the API) for a focus area, a city or a calendar (LAB-3663), ported
 * from the prototype's `follow-shared/FollowButton` (the parts the calendars use). Not following: the filled primary ("make it more
 * noticeable", 2026-12-14), or outlined with `secondary`; following: a quiet neutral outline with a grey check. What a
 * press does lives in the parent.
 */
export function FollowButton({
  following,
  onClick,
  name,
  size = 's',
  icon,
  secondary = false,
  tone = 'primary',
  disabled = false,
  className,
}: {
  following: boolean;
  onClick: (event: MouseEvent<HTMLElement>) => void;
  /** What is followed, for the accessible name ("Subscribe to Neurotech"). */
  name: string;
  size?: 'xs' | 's';
  /** Before "Subscribe": the bell promises notices, so only while calendars notify; else the plus. */
  icon?: 'bell' | 'plus';
  /** Outlined instead of filled when not following (the Calendars page's lists). */
  secondary?: boolean;
  /** `secondary`: grey, where another button is the main one (All Events' card, with "Browse calendars"). */
  tone?: 'primary' | 'secondary';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Button
      size={size}
      style={secondary || following ? 'border' : 'fill'}
      variant={following ? 'neutral' : tone}
      className={clsx(s.btn, className)}
      onClick={onClick}
      disabled={disabled}
      aria-label={following ? `Subscribed to ${name}` : `Subscribe to ${name}`}
    >
      {following ? <CheckGlyph /> : icon === 'bell' ? <BellGlyph /> : icon === 'plus' ? <PlusGlyph /> : null}
      <span>{following ? 'Subscribed' : 'Subscribe'}</span>
    </Button>
  );
}

/** The bare plus of the Follow state. */
function PlusGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 3.5v9M3.5 8h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** The bell of Subscribe while calendars notify (the prototype's, LAB-3705). */
function BellGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 11.5V7.5a4 4 0 1 1 8 0v4l1 1H3l1-1Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M6.5 14h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** The lighter check of the Following state, in grey. */
function CheckGlyph() {
  return (
    <svg className={s.icon} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M13.25 4.75 6.5 11.5 2.75 7.75"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
