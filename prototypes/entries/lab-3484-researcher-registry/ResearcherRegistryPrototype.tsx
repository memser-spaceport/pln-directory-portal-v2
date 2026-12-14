'use client';

/**
 * LAB-3484 researcher directory, v2 (design prototype, mock data only).
 *
 * v1 (prototypes/researcher-directory) is a members-style list inside the LabOS
 * nav, with a filter rail. v2 keeps that directory as its All researchers page
 * (AllResearchersView) and puts a landing in front of it. v2 changes:
 * - Standalone page: SPV Spotlight's chromeless top bar, no LabOS nav.
 * - Two views: a landing (hero, focus areas, recently updated, closing band)
 *   and All researchers (the members directory: filter rail, search, sort).
 *   The landing's focus cards open that page filtered to their area.
 * - The profile drawer: identity, facts, then Overview / Public work / People.
 * - "Add your research" opens a three-step mock walkthrough. A LabOS member
 *   (preview bar) starts with name and email from the mock profile.
 * V1 scope (standup 2026-12-04): the directory lists approved LabOS members, so a
 * new visitor meets a sign-in gate; public work comes from OpenAlex (ORCID is
 * optional); a member whose LabOS profile already holds research ("Has research
 * on LabOS") reviews the ported profile and approves it. Visibility is TBD.
 * Nothing is saved.
 */

import React, { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { SpvTopBar } from '@/components/page/spv-spotlight/SpvTopBar/SpvTopBar';
import { SpvFooter } from '@/components/page/spv-spotlight/SpvFooter/SpvFooter';
import { ArrowRightIcon } from '@/components/page/spv-spotlight/icons';
import { RegistryHero } from './RegistryHero';
import { ResearcherCard } from './ResearcherCard';
import { ResearchPulse, type PulseLayout } from './ResearchPulse';
import { AllResearchersView } from './AllResearchersView';
import { ResearcherProfileDrawer } from './ResearcherProfileDrawer';
import { JoinWalkthrough } from './JoinWalkthrough';
import { ResearcherProfilePage, type ProfileLayout } from './ResearcherProfilePage';
import { useRequestIntro } from '../intro-shared/useRequestIntro';
import {
  FOCUS_AREAS,
  MOCK_LABOS_IDENTITY,
  RESEARCHERS,
  VISITOR_OPTIONS,
  type FocusKey,
  type Researcher,
  type VisitorMode,
} from './mocks';
import s from './ResearcherRegistry.module.scss';

type View = 'landing' | 'all';

/** The landing shows the most recently updated cards; the rest live on All researchers. */
const RECENT_COUNT = 10;

const byRecent = (a: Researcher, b: Researcher) =>
  a.isYou ? -1 : b.isYou ? 1 : b.updatedAt.localeCompare(a.updatedAt);

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

export default function ResearcherRegistryPrototype() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [view, setView] = useState<View>('landing');
  const [visitor, setVisitor] = useState<VisitorMode>('new');
  const [people, setPeople] = useState<Researcher[]>(RESEARCHERS);
  const [focus, setFocus] = useState<FocusKey | null>(null);
  /** Set when a discussed topic opened All researchers. */
  const [topic, setTopic] = useState<string | null>(null);
  /** Set when the hero search opened All researchers. */
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [joinOpen, setJoinOpen] = useState(false);
  const [announce, setAnnounce] = useState('');
  /** Review switch: a profile opens in the drawer, or as its own page in the member profile layout. */
  const [profileMode, setProfileMode] = useState<'drawer' | 'page'>('drawer');
  /** With Page: the simplified member profile (default) or the Cover frame. */
  const [layout, setLayout] = useState<ProfileLayout>('simplified');
  const pageIntro = useRequestIntro();

  const you = people.find((p) => p.isYou);
  /** A ported profile waits for its owner's approval, so the ask is to review it, not to add it. */
  const joinLabel = visitor === 'ported' ? 'Review your research profile' : 'Add your research';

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

  const recent = useMemo(() => [...people].sort(byRecent).slice(0, RECENT_COUNT), [people]);

  const open = people.find((p) => p.id === openId) ?? null;
  const pageOpen = profileMode === 'page' ? open : null;

  // A page opens at its top, as a route change does.
  useEffect(() => {
    if (profileMode === 'page' && openId) {
      document.body.scrollTo({ top: 0 });
      window.scrollTo({ top: 0 });
    }
  }, [profileMode, openId]);

  /** The page body is the scroll container in this app shell, so reset both. */
  const goTo = (v: View, area: FocusKey | null = null, t: string | null = null, q = '') => {
    setView(v);
    setFocus(area);
    setTopic(t);
    setQuery(q);
    document.body.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
    setAnnounce(v === 'all' ? 'All researchers' : 'Researcher directory');
  };

  /** A hero shortcut: scroll to What researchers are discussing and mark that topic and its events. */
  const [discussed, setDiscussed] = useState<string | null>(null);
  /** Review switch: the discussing section as topics + events, or events only. */
  const [pulse, setPulse] = useState<PulseLayout>('both');
  const showDiscussed = (t: string) => {
    setDiscussed(t);
    document.getElementById('research-pulse')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setAnnounce(pulse === 'events' ? 'Upcoming events' : `${t}: discussions and upcoming events`);
  };

  const handleCreate = (r: Researcher) => {
    setPeople((ps) => [r, ...ps.filter((p) => !p.isYou)]);
    setJoinOpen(false);
    setFocus(null);
    setOpenId(r.id);
    setAnnounce(`Profile created for ${r.name}.`);
  };

  const switchVisitor = (v: VisitorMode) => {
    setVisitor(v);
    setPeople(RESEARCHERS);
    setOpenId(null);
  };

  const closing = (
    <section className={s.closing} aria-labelledby="closing-title">
      <div className={s.closingInner}>
        <h2 id="closing-title" className={s.closingTitle}>
          {you
            ? 'Keep your research up to date'
            : visitor === 'ported'
              ? 'Your research profile is ready to review'
              : 'Doing research in the network?'}
        </h2>
        <p className={s.closingLead}>
          {you
            ? 'Your card shows what you work on now. Change it when your work moves on.'
            : visitor === 'ported'
              ? 'We brought it over from your LabOS profile. Check it and approve it to appear in the directory.'
              : 'Add what you work on now and your public work, so other researchers can find you.'}
        </p>
        <button
          type="button"
          className={s.closingPill}
          onClick={() => (you ? setOpenId(you.id) : setJoinOpen(true))}
        >
          {you ? 'View your profile' : joinLabel}
          <ArrowRightIcon />
        </button>
      </div>
    </section>
  );

  return (
    <div className={s.page}>
      <SpvTopBar
        label="Researcher directory"
        account={
          visitor !== 'new'
            ? {
                name: MOCK_LABOS_IDENTITY.name,
                onProfile: () => (you ? setOpenId(you.id) : setJoinOpen(true)),
                onSignOut: () => switchVisitor('new'),
              }
            : null
        }
        onSignIn={() => switchVisitor('member')}
      />

      {pageOpen && (
        <ResearcherProfilePage
          researcher={pageOpen}
          all={people}
          intro={pageIntro}
          layout={layout}
          onOpen={setOpenId}
          onBack={() => setOpenId(null)}
          backLabel={view === 'all' ? 'Back to researchers' : 'Back to the directory'}
        />
      )}

      {/* Kept mounted under an open page, so Back returns to the same filters and search. */}
      <div hidden={!!pageOpen}>
      {view === 'landing' ? (
        <>
          <RegistryHero
            people={people}
            focusCount={FOCUS_AREAS.length}
            you={you}
            onJoin={() => setJoinOpen(true)}
            joinLabel={joinLabel}
            onOpen={setOpenId}
            onSearch={(q) => goTo('all', null, null, q)}
            pulse={pulse}
            onShortcut={showDiscussed}
          />

          {/* plrd.org's rhythm: full-width bands, a tinted one behind the cards, a dark one to close. */}
          <main className={s.main}>
            <section className={clsx(s.band, s.bandTint)} aria-labelledby="focus-title">
              <div className={clsx(s.bandInner, s.block)}>
                <div className={s.sectionHead}>
                  <p className={s.sectionEyebrow}>Focus areas</p>
                  <h2 id="focus-title" className={s.bandTitle}>
                    Start from the field you work in
                  </h2>
                </div>
                {/* Each card opens All researchers filtered to its area. */}
                <div className={s.focusGrid}>
                  {breakdown.map((f, i) => (
                    <button key={f.key} type="button" className={s.focusTile} onClick={() => goTo('all', f.key)}>
                      <span className={s.focusIndex} aria-hidden>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className={s.focusName}>{f.label}</span>
                      <span className={s.focusCount}>
                        <strong>{f.count}</strong> {f.count === 1 ? 'researcher' : 'researchers'} ·{' '}
                        {plural(f.works, 'public work')}
                      </span>
                      <span className={s.focusBar} aria-hidden>
                        <span style={{ width: `${(f.count / Math.max(1, people.length)) * 100}%` }} />
                      </span>
                      <span className={s.focusTopics}>{f.top.join(' · ') || 'No topics yet'}</span>
                      <span className={s.focusAction}>
                        See {plural(f.count, 'researcher')}
                        <ArrowRightIcon />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className={s.band} aria-labelledby="recent-title">
              <div className={clsx(s.bandInner, s.block)}>
                <div className={s.listHead}>
                  <div className={s.sectionHead}>
                    <p className={s.sectionEyebrow}>Directory</p>
                    <h2 id="recent-title" className={s.bandTitle}>
                      Recently updated
                    </h2>
                  </div>
                  {/* plrd's "View all News & Insights →": the way to the full list sits beside the heading. */}
                  <button type="button" className={s.arrowLink} onClick={() => goTo('all')}>
                    View all {people.length} researchers
                    <ArrowRightIcon />
                  </button>
                </div>
                <ul className={s.cards}>
                  {recent.map((r) => (
                    <li key={r.id}>
                      <ResearcherCard researcher={r} onOpen={setOpenId} />
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <ResearchPulse
              people={people}
              layout={pulse}
              highlight={discussed}
            />

            {closing}
          </main>
        </>
      ) : (
        <main className={s.main}>
          {/* The members directory, for researchers: filter rail, search, sort and the member card. */}
          <AllResearchersView
            key={`${focus ?? 'all'}-${topic ?? ''}-${query}`}
            people={people}
            initialFocus={focus}
            initialTopic={topic}
            initialSearch={query}
            onOpen={setOpenId}
            onBack={() => goTo('landing')}
          />
        </main>
      )}
      </div>

      <div className={s.footerWrap}>
        <SpvFooter note={<>© 2026 Protocol Labs.</>} />
      </div>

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
        <span className={clsx(s.previewLabel, s.previewLabelGap)}>Discussing</span>
        {([
          ['both', 'Topics + events'],
          ['events', 'Events only'],
        ] as const).map(([v, label]) => (
          <button
            key={v}
            type="button"
            aria-pressed={pulse === v}
            className={clsx(s.previewBtn, { [s.previewBtnOn]: pulse === v })}
            onClick={() => {
              setPulse(v);
              setDiscussed(null);
            }}
          >
            {label}
          </button>
        ))}
        <span className={clsx(s.previewLabel, s.previewLabelGap)}>Profile</span>
        {(['drawer', 'page'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={profileMode === m}
            className={clsx(s.previewBtn, { [s.previewBtnOn]: profileMode === m })}
            onClick={() => {
              setProfileMode(m);
              setOpenId(null);
            }}
          >
            {m === 'drawer' ? 'Drawer' : 'Page'}
          </button>
        ))}
        {profileMode === 'page' && (
          <>
            <span className={clsx(s.previewLabel, s.previewLabelGap)}>Layout</span>
            {(['simplified', 'cover'] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={layout === l}
                className={clsx(s.previewBtn, { [s.previewBtnOn]: layout === l })}
                onClick={() => setLayout(l)}
              >
                {l === 'simplified' ? 'Simplified' : 'Cover'}
              </button>
            ))}
          </>
        )}
      </div>

      {mounted && (
        <>
          <ResearcherProfileDrawer researcher={profileMode === 'drawer' ? open : null} all={people} onClose={() => setOpenId(null)} onOpen={setOpenId} />
          {pageIntro.layer}
          <JoinWalkthrough
            isOpen={joinOpen}
            visitor={visitor}
            onClose={() => setJoinOpen(false)}
            onCreate={handleCreate}
            onSignIn={() => switchVisitor('member')}
          />
        </>
      )}
    </div>
  );
}
