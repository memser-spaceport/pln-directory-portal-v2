'use client';

import clsx from 'clsx';
import type { MouseEvent } from 'react';

import { Button } from '@/components/common/Button';

import s from './FollowButton.module.scss';

/**
 * Subscribe / Subscribed (LAB-3705; "follow" in code and the API) for a focus area, a city or a calendar (LAB-3663), ported from the prototype's
 * `follow-shared/FollowButton` (the parts the calendars use). Not following: the filled primary ("make it more
 * noticeable", 2026-12-14), or outlined with `secondary`; following: a quiet neutral outline with a grey check. What a
 * press does lives in the parent.
 */
export function FollowButton({
  following,
  onClick,
  name,
  size = 's',
  bell = false,
  secondary = false,
  disabled = false,
  className,
}: {
  following: boolean;
  onClick: (event: MouseEvent<HTMLElement>) => void;
  /** What is followed, for the accessible name ("Subscribe to Neurotech"). */
  name: string;
  size?: 'xs' | 's';
  /** The plus before "Subscribe" (the prototype's name for it). */
  bell?: boolean;
  /** Outlined instead of filled when not following (the Calendars page's lists). */
  secondary?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Button
      size={size}
      style={secondary || following ? 'border' : 'fill'}
      variant={following ? 'neutral' : 'primary'}
      className={clsx(s.btn, className)}
      onClick={onClick}
      disabled={disabled}
      aria-label={following ? `Subscribed to ${name}` : `Subscribe to ${name}`}
    >
      {following ? <CheckGlyph /> : bell ? <PlusGlyph /> : null}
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
