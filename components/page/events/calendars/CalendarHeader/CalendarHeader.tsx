import Link from 'next/link';
import type { ReactNode } from 'react';

import { ArrowBackIcon } from '@/components/icons';

import s from './CalendarHeader.module.scss';

/**
 * The head of a calendar's own page (LAB-3667), the prototype's CalendarHeader (events-page-redesign, 2026-12-14): the
 * way back to All Events, then one white card with the cover across its top, what the calendar is, its description,
 * the meta line, and its actions opposite. No filter rail, pill rows or other events chrome on these pages.
 */
export function CalendarHeader({
  backHref,
  art,
  kicker,
  title,
  description,
  meta,
  note,
  actions,
}: {
  backHref: string;
  /** The cover: the area's art, or the calendar's. */
  art: ReactNode;
  /** "Focus area", "Your calendar · Private", "Shared calendar · by Ada". */
  kicker: ReactNode;
  title: string;
  description?: string | null;
  /** "Berlin · Hosted by PL · 12 live & upcoming · next Jan 14". */
  meta: ReactNode;
  /** What Follow does, only where there is a Follow (LAB-3714). */
  note?: string;
  /** Follow, Edit, Delete, Share. */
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
            {note && <p className={s.note}>{note}</p>}
          </div>
          <div className={s.actions}>{actions}</div>
        </div>
      </div>
    </section>
  );
}
