'use client';

import type { ReactNode } from 'react';
import clsx from 'clsx';

import { Button } from '@/components/common/Button';
import { CalendarBlankIcon } from '@/components/icons';
// Production's glossy Schedule Meeting press, as the member profile uses it.
import office from '@/components/page/member-details/OfficeHoursDetails/components/OfficeHoursView/OfficeHoursView.module.scss';

import { EnvelopeGlyph } from '../intro-shared/EnvelopeGlyph';
import { RequestIntroButton } from '../intro-shared/RequestIntroButton';
import s from './GetInTouchCard.module.scss';

/**
 * "Get in touch about" — the right-rail contact card, first drawn on the
 * research profile (LAB-3484) and shared so the member and team profiles can
 * try the same layout (profile-simplified, "Get in touch: Right rail").
 *
 * What it holds: up to three reasons to get in touch, written by the person
 * or team (an open problem, what they can help with, what they are looking
 * for), then the contact presses every profile uses. Rows without text are
 * left out.
 *
 * Paint: one brand fill per card (design-thinking lessons 20, 25). Schedule
 * Meeting is the primary when there are office hours, and the intro then
 * drops to the DS bordered neutral; alone, the intro is the glossy primary.
 */
export type TouchKind = 'problem' | 'offer' | 'seek';

const ROWS: Record<TouchKind, { label: string; icon: ReactNode }> = {
  problem: { label: 'Open problem', icon: <ProblemIcon /> },
  offer: { label: 'Can help with', icon: <OfferIcon /> },
  seek: { label: 'Looking for', icon: <SeekIcon /> },
};

export function GetInTouchCard({
  reasons,
  title = 'Get in touch about',
  className,
  children,
}: {
  reasons: Partial<Record<TouchKind, string>>;
  title?: string;
  className?: string;
  /** The presses (ScheduleMeetingPress / IntroPress), stacked full width. */
  children?: ReactNode;
}) {
  const filled = (Object.keys(ROWS) as TouchKind[]).filter((k) => reasons[k]);
  return (
    <section className={clsx(s.card, className)} aria-label={title}>
      <h2 className={s.title}>{title}</h2>
      {filled.length > 0 && (
        <ul className={s.intents}>
          {filled.map((k) => (
            <li key={k} className={s.intent}>
              <span className={s.intentIcon} aria-hidden>
                {ROWS[k].icon}
              </span>
              <span className={s.intentBody}>
                <span className={s.intentLabel}>{ROWS[k].label}</span>
                <span className={s.intentText}>{reasons[k]}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {children && <div className={s.contact}>{children}</div>}
    </section>
  );
}

/** Schedule Meeting: production's glossy press with the DS calendar glyph, full width. */
export function ScheduleMeetingPress({ href, name }: { href?: string; name?: string }) {
  return (
    <button
      type="button"
      className={clsx(office.primaryButton, s.scheduleBtn)}
      aria-label={name ? `Schedule a meeting with ${name}` : undefined}
      onClick={() => href && window.open(href, '_blank', 'noopener')}
    >
      <CalendarBlankIcon className={s.scheduleGlyph} aria-hidden="true" />
      Schedule Meeting
    </button>
  );
}

/**
 * Request an intro. `primary`: the card's only press, so intro-shared's glossy
 * button. Otherwise the DS bordered neutral under Schedule Meeting (the
 * ActionsArea pairing). Sent: intro-shared's "Intro requested" receipt.
 */
export function IntroPress({
  name,
  requested,
  onRequest,
  primary,
}: {
  name: string;
  requested: boolean;
  onRequest: () => void;
  primary: boolean;
}) {
  if (primary || requested) {
    return (
      <RequestIntroButton requested={requested} onClick={onRequest} name={name} size="s" className={s.fullPress} />
    );
  }
  return (
    <Button
      style="border"
      variant="neutral"
      size="s"
      className={s.fullPress}
      aria-label={`Request an intro to ${name}`}
      onClick={onRequest}
    >
      <EnvelopeGlyph size={16} />
      <span>Request an intro</span>
    </Button>
  );
}

const svgProps = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

function ProblemIcon() {
  return (
    <svg {...svgProps}>
      <circle cx="8" cy="8" r="6" />
      <path d="M6.3 6.2a1.8 1.8 0 1 1 2.5 1.6c-.5.2-.8.6-.8 1.1v.4M8 11.3h.01" />
    </svg>
  );
}

/* A star, not a heart: a heart reads as "like" / "favourite", and this row
   is expertise on offer. The outline star from public/icons/star-outline-gray.svg,
   redrawn on the 16px grid so it takes currentColor like its neighbours. */
function OfferIcon() {
  return (
    <svg {...svgProps}>
      <path d="M8 11.77 4.01 13.87l.77-4.44-3.23-3.14 4.46-.65L8 1.6l1.99 4.04 4.46.65-3.22 3.14.76 4.44L8 11.77Z" />
    </svg>
  );
}

function SeekIcon() {
  return (
    <svg {...svgProps}>
      <circle cx="7" cy="7" r="4.5" />
      <path d="m10.5 10.5 3 3" />
    </svg>
  );
}
