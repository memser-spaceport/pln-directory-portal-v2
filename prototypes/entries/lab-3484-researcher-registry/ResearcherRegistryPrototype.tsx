'use client';

/**
 * LAB-3484 researcher directory, v2 (design prototype, mock data only).
 *
 * v1 (pln-prototypes.vercel.app/prototypes/researcher-directory) was a
 * members-style list inside the LabOS nav, with a filter rail. Its source is
 * not in the repo, so this is a new entry under its own key. v2 changes:
 * - Standalone page: SPV Spotlight's chromeless top bar, no LabOS nav.
 * - The hero says what the directory is for, with one primary action.
 * - A focus-area breakdown is the one filter: counts and top topics per area.
 * - The profile drawer shows current research, recent public work, co-authors
 *   (from shared works) and research collaborators with a named relation.
 * - "Add your research" opens a three-step mock walkthrough. A LabOS member
 *   (preview bar) starts with name and email from the mock profile.
 * Eligibility, visibility, auth and data sources are TBD. Nothing is saved.
 */

import React, { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { SpvTopBar } from '@/components/page/spv-spotlight/SpvTopBar/SpvTopBar';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Input } from '@/components/common/form/Input';
import { ResearcherProfileDrawer } from './ResearcherProfileDrawer';
import { JoinWalkthrough } from './JoinWalkthrough';
import {
  FOCUS_AREAS,
  MOCK_LABOS_IDENTITY,
  RESEARCHERS,
  VISITOR_OPTIONS,
  formatUpdated,
  initials,
  type FocusKey,
  type Researcher,
  type VisitorMode,
} from './mocks';
import s from './ResearcherRegistry.module.scss';

export default function ResearcherRegistryPrototype() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [visitor, setVisitor] = useState<VisitorMode>('new');
  const [people, setPeople] = useState<Researcher[]>(RESEARCHERS);
  const [focus, setFocus] = useState<FocusKey | null>(null);
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [joinOpen, setJoinOpen] = useState(false);
  const [announce, setAnnounce] = useState('');

  const you = people.find((p) => p.isYou);

  const breakdown = useMemo(
    () =>
      FOCUS_AREAS.map((f) => {
        const inArea = people.filter((p) => p.focus === f.key);
        const counts = new Map<string, number>();
        inArea.forEach((p) => p.topics.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
        const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t);
        const works = inArea.reduce((n, p) => n + p.works.length, 0);
        return { ...f, count: inArea.length, works, top };
      }),
    [people],
  );

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return people
      .filter((p) => !focus || p.focus === focus)
      .filter(
        (p) =>
          !q ||
          [p.name, p.affiliation, p.role, p.current.title, ...p.topics].join(' ').toLowerCase().includes(q),
      )
      .sort((a, b) => (a.isYou ? -1 : b.isYou ? 1 : b.updatedAt.localeCompare(a.updatedAt)));
  }, [people, focus, query]);

  const open = people.find((p) => p.id === openId) ?? null;
  const activeArea = FOCUS_AREAS.find((f) => f.key === focus);

  const handleCreate = (r: Researcher) => {
    setPeople((ps) => [r, ...ps.filter((p) => !p.isYou)]);
    setJoinOpen(false);
    setFocus(null);
    setQuery('');
    setOpenId(r.id);
    setAnnounce(`Profile created for ${r.name}.`);
  };

  const switchVisitor = (v: VisitorMode) => {
    setVisitor(v);
    setPeople(RESEARCHERS);
    setOpenId(null);
  };

  return (
    <div className={s.page}>
      <SpvTopBar
        label="Researcher directory"
        account={
          visitor === 'member'
            ? {
                name: MOCK_LABOS_IDENTITY.name,
                onProfile: () => (you ? setOpenId(you.id) : setJoinOpen(true)),
                onSignOut: () => switchVisitor('new'),
              }
            : null
        }
        onSignIn={() => switchVisitor('member')}
      />

      <main className={s.main}>
        <section className={s.hero} aria-labelledby="registry-title">
          <h1 id="registry-title" className={s.heroTitle}>
            Researcher directory
          </h1>
          <p className={s.heroLead}>
            See what researchers across the Protocol Labs network work on now. Read their public work and find the
            people they work with.
          </p>
          <div className={s.heroActions}>
            {you ? (
              <Button style="border" variant="secondary" size="l" className={s.btnFlex} onClick={() => setOpenId(you.id)}>
                View your profile
              </Button>
            ) : (
              <Button size="l" className={s.btnFlex} onClick={() => setJoinOpen(true)}>
                Add your research
              </Button>
            )}
            <p className={s.heroNote}>
              {people.length} researchers · {FOCUS_AREAS.length} focus areas
            </p>
          </div>
        </section>

        <section className={s.block} aria-labelledby="focus-title">
          <div className={s.blockHead}>
            <h2 id="focus-title" className={s.blockTitle}>
              Focus areas
            </h2>
            {focus && (
              <button type="button" className={s.textButton} onClick={() => setFocus(null)}>
                Show all areas
              </button>
            )}
          </div>
          <div className={s.focusGrid}>
            {breakdown.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={focus === f.key}
                className={clsx(s.focusTile, { [s.focusTileOn]: focus === f.key })}
                onClick={() => setFocus(focus === f.key ? null : f.key)}
              >
                <span className={s.focusName}>{f.label}</span>
                <span className={s.focusCount}>
                  <strong>{f.count}</strong> {f.count === 1 ? 'researcher' : 'researchers'} · {f.works} public{' '}
                  {f.works === 1 ? 'work' : 'works'}
                </span>
                <span className={s.focusBar} aria-hidden>
                  <span style={{ width: `${(f.count / Math.max(1, people.length)) * 100}%` }} />
                </span>
                <span className={s.focusTopics}>{f.top.join(' · ') || 'No topics yet'}</span>
              </button>
            ))}
          </div>
        </section>

        <section className={s.block} aria-labelledby="list-title">
          <div className={s.listHead}>
            <h2 id="list-title" className={s.blockTitle}>
              {activeArea ? activeArea.label : 'All researchers'} <span className={s.count}>({list.length})</span>
            </h2>
            <div className={s.search}>
              <label htmlFor="registry-search" className={s.srOnly}>
                Search researchers
              </label>
              <Input
                id="registry-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, topic or lab"
              />
            </div>
          </div>

          {list.length === 0 ? (
            <div className={s.emptyState}>
              <p className={s.emptyTitle}>No researchers match this search.</p>
              <button
                type="button"
                className={s.textButton}
                onClick={() => {
                  setQuery('');
                  setFocus(null);
                }}
              >
                Clear search and focus area
              </button>
            </div>
          ) : (
            <ul className={s.cards}>
              {list.map((r) => (
                <li key={r.id}>
                  <button type="button" className={s.card} onClick={() => setOpenId(r.id)}>
                    <span className={s.avatar} aria-hidden>
                      {initials(r.name)}
                    </span>
                    <span className={s.cardBody}>
                      <span className={s.cardName}>
                        {r.name}
                        {r.isYou && <Badge variant="brand">You</Badge>}
                      </span>
                      <span className={s.cardRole}>{[r.role, r.affiliation].filter(Boolean).join(' · ')}</span>
                      <span className={s.cardLine}>{r.current.title}</span>
                      <span className={s.badges}>
                        {r.topics.map((t) => (
                          <Badge key={t}>{t}</Badge>
                        ))}
                      </span>
                      <span className={s.meta}>
                        {formatUpdated(r.updatedAt)}
                        {r.works.length > 0 && ` · ${r.works.length} public ${r.works.length === 1 ? 'work' : 'works'}`}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <p className={s.srOnly} aria-live="polite">
        {announce}
      </p>

      <div className={s.previewBar} role="group" aria-label="Prototype controls">
        <span className={s.previewLabel}>Preview as</span>
        {VISITOR_OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={visitor === o.value}
            className={clsx(s.previewBtn, { [s.previewBtnOn]: visitor === o.value })}
            onClick={() => switchVisitor(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>

      {mounted && (
        <>
          <ResearcherProfileDrawer researcher={open} all={people} onClose={() => setOpenId(null)} onOpen={setOpenId} />
          <JoinWalkthrough isOpen={joinOpen} visitor={visitor} onClose={() => setJoinOpen(false)} onCreate={handleCreate} />
        </>
      )}
    </div>
  );
}
