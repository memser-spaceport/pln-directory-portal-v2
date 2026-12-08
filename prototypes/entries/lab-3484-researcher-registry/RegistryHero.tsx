'use client';

import React, { useState } from 'react';
import clsx from 'clsx';
import { Button } from '@/components/common/Button';
import { SearchIcon } from './AllResearchersView';
import { DISCUSSED_TOPICS, RESEARCH_EVENTS } from './mocks';
import { AppLogo } from '@/components/core/navbar/components/icons';
import { ArrowRightIcon } from '@/components/page/spv-spotlight/icons';
import { PersonAvatar } from './PersonAvatar';
import type { Researcher } from './mocks';
import s from './ResearcherRegistry.module.scss';
// The product's shining primary: production hand-rolls it, follow-shared transcribes it.
import glossy from '../follow-shared/FollowButton.module.scss';

type Props = {
  people: Researcher[];
  focusCount: number;
  you?: Researcher;
  onJoin: () => void;
  /** "Add your research", or "Review your research profile" for a ported profile. */
  joinLabel: string;
  onOpen: (id: string) => void;
  /** Opens All researchers with this search (empty: everyone). */
  onSearch: (query: string) => void;
  /** Which section the shortcuts point at: topics + events, or events only. */
  pulse: 'both' | 'events';
  /** Scrolls to that section with this topic (or event id) highlighted. */
  onShortcut: (key: string) => void;
};

/** Shortcuts under the search: the three most discussed topics, or the next three events. */
const TOPIC_SHORTCUTS = DISCUSSED_TOPICS.slice(0, 3).map((t) => ({ key: t.topic, label: t.topic }));
const EVENT_SHORTCUTS = RESEARCH_EVENTS.slice(0, 3).map((e) => ({ key: e.id, label: e.short }));

const INNER = 4;
/** Faces on the orbit: the most recently updated; the count at the core says how many in all. */
const ON_ORBIT = 10;
/** Half the orbit's fixed 480px box (see .orbit). */
const CENTER = 240;

/**
 * Even spread on a ring, rotated so no two rings line up their faces. Whole
 * pixels: a fractional calc() string is rewritten by the browser and breaks
 * hydration.
 */
function place(i: number, n: number, radius: number, offsetDeg: number) {
  const a = ((360 / n) * i + offsetDeg) * (Math.PI / 180);
  return { left: Math.round(CENTER + Math.cos(a) * radius), top: Math.round(CENTER + Math.sin(a) * radius) };
}

/**
 * The landing. The H1 says what the directory is for (the top bar already names
 * it). The researchers themselves are the picture: every face on the orbit
 * opens that profile, so the art is also a way in (Framer's community section
 * on Mobbin). On a phone the orbit gives way to a facepile under the action.
 */
export const RegistryHero = ({ people, focusCount, you, onJoin, joinLabel, onOpen, onSearch, pulse, onShortcut }: Props) => {
  const [query, setQuery] = useState('');
  const ordered = [...people].sort((a, b) =>
    a.isYou ? -1 : b.isYou ? 1 : b.updatedAt.localeCompare(a.updatedAt),
  );
  const inner = ordered.slice(0, INNER);
  const outer = ordered.slice(INNER, ON_ORBIT);
  const count = `${people.length} researchers`;

  return (
    <section className={s.heroBand} aria-labelledby="registry-title">
      <div className={s.heroInner}>
        <div className={s.heroCopy}>
          {/* plrd.org's hero: a quiet uppercase eyebrow, a large light headline, a pill and a text link. */}
          <p className={s.eyebrow}>Protocol Labs network · Researcher directory</p>
          {/* The H1 is the outcome a researcher comes for (David Dow's "who else is working on this problem"). */}
          <h1 id="registry-title" className={s.heroTitle}>
            Find who else is working on your problem
          </h1>
          <p className={s.heroLead}>
            {people.length} researchers in the Protocol Labs network. See what each one works on now and ask for an
            intro.
          </p>
          {/* One clear action: search. An empty search opens everyone. */}
          <form
            className={s.heroSearch}
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              onSearch(query.trim());
            }}
          >
            <label className={s.heroSearchField}>
              <SearchIcon />
              <input
                className={s.heroSearchInput}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="A problem, topic or name"
                aria-label="Search researchers"
              />
            </label>
            <Button type="submit" size="l" className={clsx(s.btnFlex, s.pill, glossy.glossy)}>
              Find researchers
              <ArrowRightIcon />
            </Button>
          </form>
          <div className={s.heroShortcuts}>
            <span className={s.heroNote}>{pulse === 'events' ? 'Coming up:' : 'Discussed this month:'}</span>
            {/* Control chips (brand hover, focus ring), not the label Tag: each one goes somewhere. */}
            {(pulse === 'events' ? EVENT_SHORTCUTS : TOPIC_SHORTCUTS).map((c) => (
              <button key={c.key} type="button" className={clsx(s.chip, s.heroChip)} onClick={() => onShortcut(c.key)}>
                {c.label}
              </button>
            ))}
          </div>
          {/* Adding research is the second ask, for researchers not listed yet. */}
          {you ? (
            <button type="button" className={clsx(s.arrowLink, s.heroJoin)} onClick={() => onOpen(you.id)}>
              View your profile
              <ArrowRightIcon />
            </button>
          ) : (
            <p className={clsx(s.heroNote, s.heroJoin)}>
              {joinLabel === 'Add your research' ? 'Doing research in the network?' : 'Your research profile is ready.'}{' '}
              <button type="button" className={s.arrowLink} onClick={onJoin}>
                {joinLabel}
                <ArrowRightIcon />
              </button>
            </p>
          )}
          {/* Phone only: the orbit's count and faces, as one line. */}
          <div className={s.heroFacepile}>
            <span className={s.facepile} aria-hidden>
              {ordered.slice(0, 5).map((p) => (
                <PersonAvatar key={p.id} name={p.name} photo={p.photo} size="small" className={s.facepileItem} />
              ))}
            </span>
            <span className={s.heroNote}>
              {count} across {focusCount} focus areas
            </span>
          </div>
        </div>

        <div className={s.orbit} role="group" aria-label={`${count} in the directory`}>
          <span className={clsx(s.ring, s.ringInner)} aria-hidden />
          <span className={clsx(s.ring, s.ringOuter)} aria-hidden />
          {/* The network's mark at the centre (the top bar's AppLogo), the count under it. */}
          <div className={s.orbitCore}>
            <span className={s.orbitLogo} aria-hidden>
              <AppLogo />
            </span>
            <span className={s.orbitCount}>
              <strong>{people.length}</strong> researchers
            </span>
            <span className={s.orbitCoreSub}>{focusCount} focus areas</span>
          </div>
          {[
            ...inner.map((p, i) => ({ p, pos: place(i, inner.length, 118, -60), big: true })),
            ...outer.map((p, i) => ({ p, pos: place(i, outer.length, 206, -20), big: false })),
          ].map(({ p, pos, big }, i) => (
            <button
              key={p.id}
              type="button"
              className={clsx(s.orbitFace, { [s.orbitFaceBig]: big })}
              style={{ ...pos, animationDelay: `${i * 50}ms` }}
              onClick={() => onOpen(p.id)}
              aria-label={`Open ${p.name}'s profile`}
            >
              <PersonAvatar name={p.name} photo={p.photo} className={s.orbitAvatar} />
              <span className={s.orbitName} aria-hidden>
                {p.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
