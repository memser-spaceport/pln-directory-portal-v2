'use client';

import clsx from 'clsx';
import { useState } from 'react';

import { TextSwap } from '@/components/common/TextSwap';

import s from './FollowButton.module.scss';

/** Follow, Following and, on hover, Unfollow: one cell, so the button keeps its width (LAB-3481). */
const LABELS = ['Follow', 'Following', 'Unfollow'];

interface FollowButtonProps {
  following: boolean;
  onClick: (e: React.MouseEvent) => void;
  name: string;
  disabled?: boolean;
  className?: string;
  /** 'compact' is a plain text link — for sitting inline next to a name (e.g. a card header) rather than as a standalone full-width action. */
  size?: 'default' | 'compact';
}

export function FollowButton({ following, onClick, name, disabled, className, size = 'default' }: FollowButtonProps) {
  const [hovered, setHovered] = useState(false);
  /* Unfollow shows on hover only after the pointer has left the button once since the last press, so the button never
     offers to undo the press that just happened. */
  const [armed, setArmed] = useState(true);
  const active = !following ? 0 : hovered && armed && !disabled ? 2 : 1;
  /* The name starts with the visible label, so Unfollow on hover is also the name (WCAG 2.5.3 label in name). */
  const hoverProps = {
    onPointerEnter: () => setHovered(true),
    onPointerLeave: () => {
      setHovered(false);
      setArmed(true);
    },
  };
  const handleClick = (e: React.MouseEvent) => {
    setArmed(false);
    onClick(e);
  };

  if (size === 'compact') {
    return (
      <button
        type="button"
        disabled={disabled}
        className={clsx(s.compactBtn, following && s.compactFollowing, className)}
        onClick={handleClick}
        {...hoverProps}
        aria-label={`${LABELS[active]} ${name}`}
      >
        {following ? <CheckIcon /> : <PlusIcon />}
        <TextSwap labels={LABELS} active={active} />
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      className={clsx(s.btn, following ? s.following : s.follow, className)}
      onClick={handleClick}
      {...hoverProps}
      aria-label={`${LABELS[active]} ${name}`}
    >
      {following ? <CheckIcon /> : <PlusIcon />}
      <TextSwap labels={LABELS} active={active} />
    </button>
  );
}

const PlusIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M7 1.5v11M1.5 7h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path
      d="M11.667 3.5 5.25 9.917 2.333 7"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
