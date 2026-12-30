'use client';

import clsx from 'clsx';

import { Badge } from '@/components/common/Badge';

import s from './DirectoryImpact.module.scss';
import type { Mark, Reason, ReasonKind } from './mocks';

/**
 * The card's "why follow" line: one reason, picked for the viewer (see
 * memberReason / teamReason). The icon says which kind of reason it is, so a
 * row of cards can be scanned by kind: near you, can help you, on the move,
 * known for. Drawn as a tinted tag, one tint per kind (after Juicebox's and
 * Bump's tag pills on Mobbin). Wraps to two lines rather than cropping.
 */
const KIND_LABEL: Record<ReasonKind, string> = {
  near: 'Close to you',
  latest: 'Latest',
  offer: 'Can help you',
  momentum: 'Active now',
  known: 'Known for',
};

export function ReasonLine({ reason }: { reason: Reason }) {
  return (
    <p className={s.reason}>
      <span className={clsx(s.reasonTag, s[`reason_${reason.kind}`])} title={KIND_LABEL[reason.kind]}>
        <span className={s.reasonIcon}>{reason.icon ? ICON_OF[reason.icon] : ICONS[reason.kind]}</span>
        <span className={s.srOnly}>{KIND_LABEL[reason.kind]}: </span>
        <span className={s.reasonText}>{reason.text}</span>
      </span>
    </p>
  );
}

/** The corner mark: production Badge on white, an icon leading the label (MARK_ICON, below). */
export function CardMark({ mark }: { mark: Mark }) {
  const icon = MARK_ICON[mark.label];
  return (
    <Badge noBorder className={s.cardMark}>
      {icon && <span className={s.cardMarkIcon}>{icon}</span>}
      {mark.label}
    </Badge>
  );
}

const svg = (children: React.ReactNode) => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    {children}
  </svg>
);
const stroke = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/**
 * Office-hours topics: production's "Available to connect" calendar
 * (MemberCard's CalendarIcon path, 12px), in currentColor so it takes the tag's
 * tint — the tag and the badge above it point at the same booking.
 */
const CALENDAR = (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path
      d="M9.75 1.5H8.625V1.125a.375.375 0 0 0-.75 0V1.5h-3.75V1.125a.375.375 0 0 0-.75 0V1.5H2.25a.75.75 0 0 0-.75.75v7.5a.75.75 0 0 0 .75.75h7.5a.75.75 0 0 0 .75-.75v-7.5a.75.75 0 0 0-.75-.75Zm-6.375.75v.375a.375.375 0 0 0 .75 0V2.25h3.75v.375a.375.375 0 0 0 .75 0V2.25h1.125v1.5h-7.5v-1.5h1.125Zm6.375 7.5h-7.5V4.5h7.5v5.25Z"
      fill="currentColor"
    />
  </svg>
);

const BRIEFCASE = svg(
  <>
    <rect x="2" y="5" width="12" height="8.5" rx="1.5" {...stroke} />
    <path d="M5.5 5V3.5A1 1 0 0 1 6.5 2.5h3a1 1 0 0 1 1 1V5M2 9h12" {...stroke} />
  </>,
);

const COIN = svg(
  <>
    <circle cx="8" cy="8" r="6" {...stroke} />
    <path
      d="M9.75 6.25c-.3-.6-1-1-1.75-1-1 0-1.75.55-1.75 1.35C6.25 8.4 9.75 7.6 9.75 9.4c0 .8-.75 1.35-1.75 1.35-.75 0-1.45-.4-1.75-1M8 4.25v.9M8 10.85v.9"
      {...stroke}
    />
  </>,
);

const ICON_OF: Record<NonNullable<Reason['icon']>, React.ReactNode> = {
  calendar: CALENDAR,
  raising: COIN,
  // Price tag
  deal: svg(
    <>
      <path d="M8.5 2H14v5.5l-6.6 6.6a1 1 0 0 1-1.4 0L1.9 10a1 1 0 0 1 0-1.4L8.5 2Z" {...stroke} />
      <circle cx="11" cy="5" r=".9" fill="currentColor" />
    </>,
  ),
  // Newspaper
  news: svg(
    <>
      <rect x="2" y="3" width="12" height="10" rx="1.5" {...stroke} />
      <path d="M5 6.25h6M5 9.75h3.5" {...stroke} />
    </>,
  ),
};

const ICONS: Record<ReasonKind, React.ReactNode> = {
  // Map pin
  near: svg(
    <>
      <path d="M8 14s4.5-3.6 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 10.4 8 14 8 14Z" {...stroke} />
      <circle cx="8" cy="6.5" r="1.6" {...stroke} />
    </>,
  ),
  latest: BRIEFCASE,
  offer: BRIEFCASE,
  // Trending up
  momentum: svg(<path d="M2 11.5 6 7.5l2.5 2.5L14 4.5M10 4.5h4v4" {...stroke} />),
  // Star
  known: svg(<path d="m8 2 1.8 3.7 4 .6-2.9 2.8.7 4L8 11.2 4.4 13.1l.7-4L2.2 6.3l4-.6L8 2Z" {...stroke} />),
};

/**
 * Corner mark icons (user, 2026-12-09: icons instead of colour dots — a dot
 * said "something" in a colour you had to learn; an icon says what). Same
 * stroke style as the reason tags, all in one neutral grey (user: "make icons
 * not colorful") — the word carries the meaning, the icon only helps scanning.
 */
const MARK_ICON: Record<string, React.ReactNode> = {
  // Cube (user's pick for Portfolio)
  Portfolio: svg(
    <>
      <path d="M8 1.75 13.5 4.75v6.5L8 14.25l-5.5-3v-6.5L8 1.75Z" {...stroke} />
      <path d="M2.5 4.75 8 7.75l5.5-3M8 7.75v6.5" {...stroke} />
    </>,
  ),
  Investor: COIN,
  // Microphone
  Speaker: svg(
    <>
      <rect x="5.75" y="1.75" width="4.5" height="7.5" rx="2.25" {...stroke} />
      <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.25" {...stroke} />
    </>,
  ),
  // Calendar — hosted an event
  Host: CALENDAR,
};
