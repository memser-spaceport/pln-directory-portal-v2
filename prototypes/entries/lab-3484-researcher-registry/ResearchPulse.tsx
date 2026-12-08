'use client';

/**
 * "What researchers are discussing": the two needs from the 2026-12-04 review
 * (David Dow): find active discussions in your problem area, and the
 * conferences where those people meet.
 *
 * Two layouts (review bar, "Discussing"):
 * - Topics + events: two cards.
 *   - Being discussed: the topics with the most forum threads and news in the
 *     last 30 days, each with its newest thread. The whole row opens the
 *     forum in a new tab: the discussion lives there.
 *   - Upcoming events: the next four research events the Events page tracks.
 * - Events only: no topics; the next six events as a card grid.
 *
 * Every row and card is one click target: the title is the link and its
 * ::after covers the block (stretched link), so there is one tab stop and one
 * accessible name per item. Mock data only.
 */

import React from 'react';
import clsx from 'clsx';
import { ArrowRightIcon, ExternalIcon } from '@/components/page/spv-spotlight/icons';
import { PersonAvatar } from './PersonAvatar';
import {
  DISCUSSED_TOPICS,
  RESEARCH_EVENTS,
  eventDay,
  focusLabel,
  formatEventDates,
  formatUpdated,
  type Researcher,
  type ResearchEvent,
} from './mocks';
import s from './ResearcherRegistry.module.scss';

export type PulseLayout = 'both' | 'events';

type Props = {
  people: Researcher[];
  layout: PulseLayout;
  /**
   * Set by a hero shortcut. Topics + events: a topic, marking its row and the
   * events in its focus area. Events only: an event id.
   */
  highlight?: string | null;
};

const FACES = 3;
/** The production forum feed. It has categories, not topics, so every discussion row opens the feed. */
const FORUM_URL = '/forum?cid=0';
const EVENTS_BESIDE_TOPICS = 4;

/** "Yesterday", "4 days ago": a thread's date, without the profile's "Updated". */
const threadDate = (d: string) => {
  const rel = formatUpdated(d).replace(/^Updated /, '');
  return rel.charAt(0).toUpperCase() + rel.slice(1);
};

export const EventBody = ({ ev, people }: { ev: ResearchEvent; people: Researcher[] }) => {
  const { month, day } = eventDay(ev.start);
  const faces = people.filter((p) => p.focus === ev.focus && p.photo && !p.isYou).slice(0, FACES);
  return (
    <>
      <span className={s.dateTile} aria-hidden>
        <span className={s.dateMonth}>{month}</span>
        <span className={s.dateDay}>{day}</span>
      </span>
      <div className={s.pulseMain}>
        {/* Stretched link: its ::after makes the whole row or card the target. */}
        <a href="#" className={clsx(s.pulseLink, s.pulseEventTitle)} onClick={(e) => e.preventDefault()}>
          {ev.name}
          <span className={s.workOut} aria-hidden>
            <ExternalIcon />
          </span>
        </a>
        <p className={s.meta}>
          {formatEventDates(ev.start, ev.end)} · {ev.place} · {focusLabel(ev.focus)}
        </p>
        <div className={s.going}>
          <span className={s.facepile} aria-hidden>
            {faces.map((p) => (
              <PersonAvatar
                key={p.id}
                name={p.name}
                photo={p.photo}
                size="small"
                className={clsx(s.facepileItem, s.goingFace)}
              />
            ))}
          </span>
          <span className={s.meta}>{ev.going} going</span>
        </div>
      </div>
    </>
  );
};

const AllEvents = () => (
  <a href="#" className={s.arrowLink} onClick={(e) => e.preventDefault()}>
    All events
    <ArrowRightIcon />
  </a>
);

export const ResearchPulse = ({ people, layout, highlight = null }: Props) => {
  if (layout === 'events') {
    return (
      <section id="research-pulse" className={clsx(s.band, s.bandTint, s.pulseSection)} aria-labelledby="pulse-title">
        <div className={clsx(s.bandInner, s.block)}>
          <div className={s.listHead}>
            <div className={s.sectionHead}>
              <p className={s.sectionEyebrow}>Coming up</p>
              <h2 id="pulse-title" className={s.bandTitle}>
                Where researchers meet next
              </h2>
            </div>
            <AllEvents />
          </div>
          <ul className={s.eventGrid}>
            {RESEARCH_EVENTS.map((ev) => (
              <li key={ev.id} className={clsx(s.eventCard, { [s.eventCardOn]: ev.id === highlight })}>
                <EventBody ev={ev} people={people} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }

  const area = DISCUSSED_TOPICS.find((t) => t.topic === highlight)?.focus ?? null;
  return (
    <section id="research-pulse" className={clsx(s.band, s.bandTint, s.pulseSection)} aria-labelledby="pulse-title">
      <div className={clsx(s.bandInner, s.block)}>
        <div className={s.sectionHead}>
          <p className={s.sectionEyebrow}>This month</p>
          <h2 id="pulse-title" className={s.bandTitle}>
            What researchers are discussing
          </h2>
        </div>

        <div className={s.pulseGrid}>
          <div className={s.pulseCol}>
            <div className={s.pulseHead}>
              <h3 className={s.blockTitle}>Being discussed</h3>
              <p className={s.meta}>Forum threads and news in the last 30 days</p>
            </div>
            <ol className={s.pulseList}>
              {DISCUSSED_TOPICS.map((t, i) => {
                const working = people.filter((p) => p.topics.includes(t.topic)).length;
                return (
                  <li key={t.topic} className={clsx(s.pulseRow, { [s.pulseRowOn]: t.topic === highlight })}>
                    <span className={s.pulseRank} aria-hidden>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div className={s.pulseMain}>
                      <a
                        href={FORUM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={clsx(s.pulseLink, s.pulseTopic)}
                        aria-label={`${t.topic}: ${t.discussions} discussions on the forum (opens in a new tab)`}
                      >
                        {t.topic}
                        <span className={s.workOut} aria-hidden>
                          <ExternalIcon />
                        </span>
                      </a>
                      <p className={s.meta}>
                        {focusLabel(t.focus)} · {t.discussions} discussions ·{' '}
                        {working === 1 ? '1 researcher' : `${working} researchers`}
                      </p>
                      <p className={s.pulseThread}>
                        <span className={s.pulseThreadTitle}>“{t.latest.title}”</span>
                        <span className={s.pulseThreadDate}>{threadDate(t.latest.date)}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className={s.pulseCol}>
            <div className={s.pulseHead}>
              <h3 className={s.blockTitle}>Upcoming events</h3>
              <p className={s.meta}>Research events from the Events page</p>
            </div>
            <ul className={s.pulseList}>
              {RESEARCH_EVENTS.slice(0, EVENTS_BESIDE_TOPICS).map((ev) => (
                <li key={ev.id} className={clsx(s.pulseRow, { [s.pulseRowOn]: ev.focus === area })}>
                  <EventBody ev={ev} people={people} />
                </li>
              ))}
            </ul>
            <AllEvents />
          </div>
        </div>
      </div>
    </section>
  );
};
