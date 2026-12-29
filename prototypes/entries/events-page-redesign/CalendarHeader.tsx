'use client';

/**
 * The head of a calendar's own page (`?page=area&focus=`, `?page=calendar&id=`; 2026-12-14 standup).
 * R&D asked to route people to one focus area's events "and see nothing else … of the directory":
 * the global nav stays (Anuj and Vova: "we'll have to keep it for now"), but the page has no filter
 * rail, no pill rows and no other events chrome. It is a cover, what the calendar is, its description
 * (Anuj: "you understand what Neurotech is"), Follow and Share, then the calendar's events.
 */

import Link from 'next/link';
import type { ReactNode } from 'react';

import { ArrowBackIcon } from '@/components/icons';

import s from './CalendarHeader.module.scss';

export function CalendarHeader({
  backHref,
  art,
  kicker,
  title,
  description,
  meta,
  actions,
}: {
  backHref: string;
  /** The cover: the area's art, or the calendar's. */
  art: ReactNode;
  /** "Focus area", "Curated calendar", "Your calendar · Private". */
  kicker: ReactNode;
  title: string;
  description?: string;
  /** "Hosted by DeSci Labs · 12 upcoming · next Jan 14". */
  meta: ReactNode;
  /** Follow, Share. */
  actions: ReactNode;
}) {
  return (
    <section className={s.root} aria-labelledby="calendar-title">
      <Link href={backHref} className={s.back}>
        <ArrowBackIcon width={16} height={16} />
        All events
      </Link>
      <div className={s.card}>
        <div className={s.cover} aria-hidden>
          {art}
        </div>
        <div className={s.body}>
          <div className={s.text}>
            <span className={s.kicker}>{kicker}</span>
            <h1 id="calendar-title" className={s.title}>
              {title}
            </h1>
            {description && <p className={s.description}>{description}</p>}
            <p className={s.meta}>{meta}</p>
          </div>
          <div className={s.actions}>{actions}</div>
        </div>
      </div>
    </section>
  );
}
