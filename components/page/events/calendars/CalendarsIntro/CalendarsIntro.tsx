'use client';

/**
 * The Calendars page's intro (LAB-3705), the prototype's CalendarsIntro (events-page-redesign, 2026-12-21): a picture
 * tile, a title, two lines, step dashes and Next, under the page's title in place of its line. The last step's button is
 * "Got it" and closes it; ✕ closes it at any step. The dashes are buttons, so a step can be read again without Back.
 * It promises notices, so the page shows it only while calendars notify, until it is closed once in this browser.
 * With `email` (the daily calendar update email is on, LAB-3751) the Subscribe step says that email comes too.
 */

import clsx from 'clsx';
import { useState } from 'react';

import { Button } from '@/components/common/Button';
import { CloseIcon } from '@/components/icons';

import s from './CalendarsIntro.module.scss';

const STEPS: { title: string; text: string; glyph: 'calendar' | 'plus' | 'bell' | 'create' }[] = [
  {
    title: 'Welcome to Calendars',
    text: 'A calendar is a set of events that share a focus area, a city or a host. Here is how they work.',
    glyph: 'calendar',
  },
  {
    title: 'Subscribe to get notified',
    text: 'Press Subscribe on any calendar below. We’ll notify you when it adds an event, or when one of its events changes, like a new date or venue.',
    glyph: 'plus',
  },
  {
    title: 'Find them next to the events',
    text: 'Calendars you subscribe to are listed in Your calendars, beside the events list on All Events. Open one to see only its events.',
    glyph: 'bell',
  },
  {
    title: 'Make your own',
    text: 'Create a calendar from any mix of focus areas, cities and hosts. It stays private unless you share it.',
    glyph: 'create',
  },
];

const SUBSCRIBE_STEP = 1;
const DAILY_EMAIL_LINE = 'You’ll also get one email a day with updates.';

export function CalendarsIntro({ email = false, onClose }: { email?: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  const cur =
    email && step === SUBSCRIBE_STEP
      ? { ...STEPS[step], text: `${STEPS[step].text} ${DAILY_EMAIL_LINE}` }
      : STEPS[step];

  return (
    <section className={s.card} aria-labelledby="calendars-intro-title" aria-roledescription="Introduction">
      <div className={s.art} aria-hidden>
        <span className={clsx(s.sheet, s.sheetBack2)} />
        <span className={clsx(s.sheet, s.sheetBack1)} />
        <span key={step} className={clsx(s.sheet, s.sheetFront)}>
          <span className={s.mark}>
            <Glyph name={cur.glyph} />
          </span>
          <span className={clsx(s.line, s.lineLong)} />
          <span className={clsx(s.line, s.lineShort)} />
          <span className={s.sheetFoot}>
            <span className={clsx(s.line, s.lineMid)} />
            <span className={s.dot} />
          </span>
        </span>
      </div>

      <div className={s.body}>
        {/* The live region stays while its step changes, or nothing would be read out. */}
        <div aria-live="polite">
          <div key={step} className={s.copy}>
            <h2 id="calendars-intro-title" className={s.title}>
              {cur.title}
            </h2>
            <p className={s.text}>{cur.text}</p>
          </div>
        </div>

        <div className={s.foot}>
          <div className={s.steps} role="group" aria-label="Steps">
            {STEPS.map((st, i) => (
              <button
                key={st.title}
                type="button"
                className={clsx(s.stepDash, i === step && s.stepDashOn)}
                aria-label={`Step ${i + 1} of ${STEPS.length}: ${st.title}`}
                aria-current={i === step ? 'step' : undefined}
                onClick={() => setStep(i)}
              />
            ))}
          </div>
          <Button style="fill" variant="primary" size="s" onClick={() => (last ? onClose() : setStep(step + 1))}>
            {last ? 'Got it' : 'Next'}
          </Button>
        </div>
      </div>

      <button type="button" className={s.close} onClick={onClose} aria-label="Close introduction">
        <CloseIcon width={16} height={16} />
      </button>
    </section>
  );
}

function Glyph({ name }: { name: 'calendar' | 'plus' | 'bell' | 'create' }) {
  const common = { width: 18, height: 18, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true } as const;
  if (name === 'plus')
    return (
      <svg {...common}>
        <path d="M8 3.5v9M3.5 8h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  if (name === 'bell')
    return (
      <svg {...common}>
        <path
          d="M4 11.5V7.5a4 4 0 1 1 8 0v4l1 1H3l1-1Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M6.5 14h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg {...common}>
      <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2.5 6.5h11M5.5 2v2.5M10.5 2v2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      {name === 'create' && (
        <path d="M8 8.5v3.5M6.25 10.25h3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      )}
    </svg>
  );
}
