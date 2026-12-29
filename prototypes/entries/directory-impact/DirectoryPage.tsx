'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import clsx from 'clsx';

import { CloseIcon } from '@/components/icons';
import { MobileFilterWrapper } from '@/components/common/filters/MobileFilterWrapper';
import { SortDropdown } from '@/components/common/filters/SortDropdown';

// Production members page shell + grid, and the members listing prototype's rail
// and toolbar, so both directories share one frame (production's teams page is
// the same rail + toolbar grammar).
import shell from '@/app/members/(members-page)/@content/page.module.scss';
import grid from '@/components/page/members/MemberInfiniteList/MemberInfiniteList.module.scss';
// Production Home's news pills, at the events redesign's page size (.pill below).
import news from '@/components/page/home/TeamNews/TeamNews.module.scss';
import mp from '../members/MembersPrototype.module.scss';
// The review band other prototypes use (events-page-redesign, home-v2).
import feed from '../newsfeed/Newsfeed.module.scss';
import v0 from '../newsfeed-v0/NewsfeedV0.module.scss';
import home from '../home-v2/HomeV2Prototype.module.scss';
import s from './DirectoryImpact.module.scss';

import { AbstractArt } from './AbstractArt';
import { AppliedFiltersBar, type AppliedChip } from './AppliedFiltersBar';
// The events redesign's focus-area dot, so an area is one colour on both surfaces.
import {
  NEW_WINDOW_DAYS,
  TIERS,
  VIEWER,
  type Collection,
  type Mark,
  type Reason,
  type Tier,
  type ViewCtx,
} from './mocks';
import { CardMark, ReasonLine } from './WhyFollow';
import type { FilterMatch } from './DirectoryFilters';

type Sort = 'default' | 'recent' | 'asc' | 'desc';
type Option = 'tiers' | 'collections';

// "Impact" is gone (Anuj, 2026-12-11): Default is production's order — teams by
// priority, members by their team's priority. Activity points are out for now.
const SORT_OPTIONS = [
  { value: 'default', label: 'Default' },
  { value: 'recent', label: 'Recently joined' },
  { value: 'asc', label: 'A-Z (Ascending)' },
  { value: 'desc', label: 'Z-A (Descending)' },
];

/** "New this month" shows only when it has at least this many (Anuj, 2026-12-11). */
const NEW_MIN = 10;

// B leads: for a finding tool, a collection pill gets there in one press
// (grill Q5/Q10, 2026-12-09). It opens by default and says it's the pick.
const OPTIONS: { value: Option; label: string }[] = [
  { value: 'collections', label: 'B · Collections (recommended)' },
  { value: 'tiers', label: 'A · Portfolio first' },
];

/** One row of the review dock: a label, a segmented switch, an optional note. */
function DockSwitch<V extends string>({
  label,
  options,
  value,
  onChange,
  note,
}: {
  label: string;
  options: { value: V; label: string }[];
  value: V | null;
  onChange: (v: V) => void;
  note?: string;
}) {
  return (
    <div className={clsx(v0.switchBar, s.dockRow)}>
      <span className={clsx(v0.switchLabel, s.dockLabel)}>{label}</span>
      <div className={clsx(v0.switch, home.reviewSwitch, s.dockSwitch)} role="tablist" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={value === o.value}
            className={clsx(v0.switchBtn, s.dockBtn, value === o.value && clsx(v0.switchBtnActive, s.dockBtnActive))}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
      {note && <span className={clsx(v0.switchNote, feed.reviewNote, s.dockNote)}>{note}</span>}
    </div>
  );
}

const ALL = 'all';
const RECENT = 'recent';

/** People or teams shown in a collection card. */
const PER_CARD = 3;

/** One way a member looks for someone, played out in each option. */
export interface Scenario {
  key: string;
  label: string;
  /** Option A: what they type. */
  search: string;
  /** Option B: the collection pill they press (and, if needed, what they type). */
  collection: string;
  collectionSearch?: string;
}

/**
 * One figure in a chosen group's summary. Two of them act (Anuj's review,
 * 2026-12-11): "N teams" opens the Teams page filtered to those teams ("Takes
 * user to a filtered view of the teams page?"), and office hours applies the
 * rail's office-hours filter ("Should this be a filter?").
 */
export interface Stat {
  value: number;
  label: string;
  href?: string;
  /** A rail param this figure turns on and off. */
  filter?: string;
}

export interface Summary {
  stats: Stat[];
}

/** A scope another page sent this one to ("Teams of Founders"), from the URL. */
export interface LinkedScope {
  label: string;
  ids: Set<string>;
}

// No colour dots anywhere in the summary or rows (user, 2026-12-09): the
// focus-area colours are an events-page convention, not design-system colours.

export interface DirectoryConfig<T> {
  title: 'Members' | 'Teams';
  /** "members" / "teams". */
  noun: string;
  searchPlaceholder: string;
  items: T[];
  idOf: (x: T) => string;
  nameOf: (x: T) => string;
  matches: (x: T, q: string) => boolean;
  /** Default order: lower first (a team's priority), then by name. */
  rank: (x: T) => number;
  joinedDaysAgo: (x: T) => number;
  /** One person or team inside a collection card. */
  /** `dot`: a colour leading the sub line (a team's focus area). */
  row: (x: T) => { image: string; name: string; sub: string; square?: boolean };
  /** Option A: the tier and what each is called. */
  tierOf: (x: T, ctx: ViewCtx) => Tier;
  tierTitle: Record<Tier, string>;
  /** Option B: the collections. */
  collections: Collection[];
  inCollection: (x: T, key: string) => boolean;
  /**
   * Sections for a chosen collection, in this order; items with no title go last, under
   * Other. `filter` is the rail param See all sets, so the section opens as that filter.
   */
  groupsFor?: (pick: string) => { titles: readonly string[]; of: (x: T) => string | undefined; filter: string } | null;
  /** Production's filter rail for this page (DirectoryFilters.tsx), scoped to the chosen pill… */
  filters: (scope: string, onClose?: () => void) => ReactNode;
  /** …and the hook that applies it to the list. Called once per render. */
  useFilterMatch: () => FilterMatch<T>;
  scenarios: Scenario[];
  /** What a chosen pill's group is made of: totals, then the leading focus areas, tags, teams… */
  summarize: (rows: T[], pick: string) => Summary;
  /** A scope read from the page's URL on arrival (Teams: `?members=<group>`). */
  scopeFromUrl?: (params: URLSearchParams) => LinkedScope | null;
  href: string;
  /** The card's "why follow" line, picked for the viewer, and its credibility mark. */
  reason: (x: T, ctx: ViewCtx) => Reason;
  mark: (x: T, ctx: ViewCtx) => Mark | null;
  /** News of the teams in the list, above everything the pills change (Teams only). */
  renderNews?: (rows: T[]) => ReactNode;
  /** `line` is the card's bottom line: the "why follow" reason. */
  renderCard: (x: T, line: ReactNode) => ReactNode;
}

/**
 * Members and Teams in the Default order, with two options to compare:
 *
 *  A · Portfolio first — pills and cards are the tiers (portfolio, then everyone else); the
 *      grid under them is split by tier.
 *  B · Collections — pills and cards are collections (founders, investors,
 *      researchers, Protocol Labs support); the grid is one list.
 *
 * In both, a pill row under the toolbar chooses what the page shows ("All", a
 * tier or collection, "New this month" when it has 10+). On "All" the cards sit above the
 * grid: wide, with an illustrated header and three people across, so they read
 * as a different thing from the member cards under them. The pills replace the
 * rail checkboxes for the same choice — one control, not two.
 *
 * The order is never drawn: priority is PL's own ranking.
 */
export function DirectoryPage<T>(cfg: DirectoryConfig<T>) {
  const [mounted, setMounted] = useState(false);
  const [linked, setLinked] = useState<LinkedScope | null>(null);
  useEffect(() => {
    setMounted(true);
    setLinked(cfg.scopeFromUrl?.(new URLSearchParams(window.location.search)) ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [option, setOption] = useState<Option>('collections');
  const [scenario, setScenario] = useState<string | null>(null);
  const [pick, setPick] = useState<string>(ALL);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<Sort>('default');
  const filter = cfg.useFilterMatch();
  // Review condition: who's looking.
  const [signedIn, setSignedIn] = useState(true);
  // Below 1024 the dock folds to a one-line handle (user ask, 2026-12-09).
  const [dockOpen, setDockOpen] = useState(true);
  const bodyRef = useRef<HTMLDivElement>(null);
  const ctx = useMemo<ViewCtx>(() => ({ signedIn }), [signedIn]);
  const tiers = TIERS;

  const anyChecked = filter.count > 0;
  const q = search.trim().toLowerCase();
  const atRest = pick === ALL && !q && !anyChecked && sort === 'default' && !linked;

  const byDefault = (a: T, b: T) => cfg.rank(a) - cfg.rank(b) || cfg.nameOf(a).localeCompare(cfg.nameOf(b));
  const isRecent = (x: T) => cfg.joinedDaysAgo(x) <= NEW_WINDOW_DAYS;

  /** Does x belong to the pill `key` in the current option? */
  const inPick = (x: T, key: string) => {
    if (key === ALL) return true;
    if (key === RECENT) return isRecent(x);
    return option === 'tiers' ? cfg.tierOf(x, ctx) === key : cfg.inCollection(x, key);
  };

  const list = useMemo(() => {
    const rows = cfg.items.filter(
      (x) => inPick(x, pick) && (!q || cfg.matches(x, q)) && filter.match(x) && (!linked || linked.ids.has(cfg.idOf(x))),
    );
    const cmp: Record<Sort, (a: T, b: T) => number> = {
      default: byDefault,
      recent: (a, b) => cfg.joinedDaysAgo(a) - cfg.joinedDaysAgo(b),
      asc: (a, b) => cfg.nameOf(a).localeCompare(cfg.nameOf(b)),
      desc: (a, b) => cfg.nameOf(b).localeCompare(cfg.nameOf(a)),
    };
    return rows.sort(cmp[pick === RECENT && sort === 'default' ? 'recent' : sort]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, sort, filter, pick, option, ctx, linked]);

  if (!mounted) return <div className={shell.members} />;

  const reset = () => {
    filter.clear();
    setSearch('');
    setSort('default');
    setPick(ALL);
  };

  /** Play a scenario in an option: what a member would type or press there. */
  const play = (key: string | null, opt: Option) => {
    reset();
    setScenario(key);
    const sc = cfg.scenarios.find((x) => x.key === key);
    if (!sc) return;
    if (opt === 'tiers') setSearch(sc.search);
    else {
      setPick(sc.collection);
      if (sc.collectionSearch) setSearch(sc.collectionSearch);
    }
  };

  const switchOption = (opt: Option) => {
    setOption(opt);
    play(scenario, opt);
  };

  // The pills: All, then the tiers (A) or collections (B), then New this month —
  // hidden while it holds fewer than NEW_MIN, where it would read as a dead end.
  const newCount = cfg.items.filter(isRecent).length;
  // No sub-texts under the groups' titles for the first iteration (Anuj's review,
  // 2026-12-11: "These sub-texts are still not great. Maybe we drop it").
  const pills: { key: string; label: string }[] = [
    { key: ALL, label: 'All' },
    ...(option === 'tiers'
      ? tiers.map((t) => ({ key: t, label: cfg.tierTitle[t] }))
      : cfg.collections.map((c) => ({ key: c.key, label: c.title }))),
    ...(newCount >= NEW_MIN ? [{ key: RECENT, label: 'New this month' }] : []),
  ];
  const pickedPill = pills.find((p) => p.key === pick);
  const countOf = (key: string) => cfg.items.filter((x) => inPick(x, key)).length;

  // The quick filter's pills, counted inside the chosen group. One that matches
  // nobody there is left out, unless it is on, so it can still be turned off.
  const quick = filter.quick;
  const quickPills = (quick?.values ?? [])
    .map((value) => ({
      value,
      on: !!quick?.selected.includes(value),
      count: cfg.items.filter((x) => inPick(x, pick) && quick?.valueOf(x) === value).length,
    }))
    .filter((p) => p.count > 0 || p.on);
  const showQuick = quickPills.length > 1 || quickPills.some((p) => p.on);

  const activeScenario = cfg.scenarios.find((x) => x.key === scenario);
  const scenarioNote = () => {
    if (!activeScenario) return 'Pick a search to see how a member finds someone in each option.';
    const coll = cfg.collections.find((c) => c.key === activeScenario.collection);
    const path =
      option === 'tiers'
        ? `Types “${activeScenario.search}” in search`
        : `Presses ${coll?.title}${activeScenario.collectionSearch ? `, types “${activeScenario.collectionSearch}”` : ''}`;
    const first = list[0];
    return first
      ? `${path} → ${list.length} ${list.length === 1 ? cfg.noun.replace(/s$/, '') : cfg.noun}, ${cfg.nameOf(first)} first.`
      : `${path} → nothing found.`;
  };

  const clearLinked = () => {
    setLinked(null);
    window.history.replaceState(null, '', window.location.pathname);
  };

  // Everything narrowing the list except the pill, which stays pressed in its
  // row: the scope another page sent, the search, then the rail's values.
  const chips: AppliedChip[] = [
    ...(linked ? [{ id: 'linked', label: linked.label, onRemove: clearLinked }] : []),
    ...(q ? [{ id: 'search', label: `“${search.trim()}”`, onRemove: () => setSearch('') }] : []),
    ...filter.chips,
  ];
  const clearChips = () => {
    if (linked) clearLinked();
    setSearch('');
    filter.clear();
  };
  const countText = `${list.length} ${list.length === 1 ? cfg.noun.replace(/s$/, '') : cfg.noun}${
    pick !== ALL && pickedPill ? ` in ${pickedPill.label}` : ''
  }`;

  const choose = (key: string) => {
    setPick(key);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // A tier mark (Portfolio) says nothing under a heading or pill
  // that already names the tier, so it drops there.
  const tierShown = option === 'tiers' && (sort === 'default' && pick === ALL ? true : TIERS.includes(pick as Tier));
  const cards = (rows: T[], areaShown = !!filter.get('focusAreas')) =>
    rows.map((x) => {
      const mark = cfg.mark(x, ctx);
      // A mark drops where the page already says it: a tier under its heading
      // or pill, a collection mark (Investor) under its own collection pill.
      const showMark =
        mark && !(mark.tier && tierShown) && !(mark.collection && option === 'collections' && pick === mark.collection);
      return (
        <Link key={cfg.idOf(x)} href={cfg.href} className={clsx(grid.member, s.cardLink)}>
          {showMark && <CardMark mark={mark} />}
          {cfg.renderCard(x, <ReasonLine reason={cfg.reason(x, { ...ctx, areaShown })} />)}
        </Link>
      );
    });

  // The cards above the grid on "All": every pill but All and New this month
  // (and A's "other", which is the rest rather than a list).
  const collectionCards = pills.filter((p) => p.key !== ALL && p.key !== RECENT && p.key !== 'other');

  // A search, a filter or another sort asks for one list, so the groups step aside.
  const groups =
    option === 'collections' && sort === 'default' && !chips.length ? (cfg.groupsFor?.(pick) ?? null) : null;
  const openGroup = (title: string) => {
    filter.set(groups!.filter, title);
    bodyRef.current?.scrollIntoView({ block: 'start' });
  };

  const grouped = option === 'tiers' && sort === 'default' && pick === ALL;

  return (
    <div className={clsx(s.root, !dockOpen && s.rootDockClosed)}>
      {/* Review dock: fixed to the bottom of the screen, black, so it reads as
          scaffolding around the page rather than part of it (user ask,
          2026-12-09). Four rows: the option, three searches played out in it,
          the card line, and the two review conditions side by side. */}
      <div className={clsx(s.dock, !dockOpen && s.dockClosed)} role="region" aria-label="Prototype review controls">
        {/* Phones and tablets only: fold the dock to this line. It names the
            option on show, so a folded dock still says what's being reviewed. */}
        <button
          type="button"
          className={s.dockHandle}
          aria-expanded={dockOpen}
          aria-controls="directory-review-rows"
          onClick={() => setDockOpen((o) => !o)}
        >
          <span>
            Review controls
            <span className={s.dockHandleNote}> · {OPTIONS.find((o) => o.value === option)?.label}</span>
          </span>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className={s.dockChevron}>
            <path
              d="m4 10 4-4 4 4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <div id="directory-review-rows" className={s.dockRows}>
          <DockSwitch label="Option" options={OPTIONS} value={option} onChange={switchOption} />
          <DockSwitch
            label="Find"
            options={cfg.scenarios.map((o) => ({ value: o.key, label: o.label }))}
            value={scenario}
            onChange={(v) => play(scenario === v ? null : v, option)}
            note={scenarioNote()}
          />
          <DockSwitch
              label="Viewer"
              options={[
                { value: 'in', label: 'Signed in' },
                { value: 'out', label: 'Signed out' },
              ]}
              value={signedIn ? 'in' : 'out'}
              onChange={(v) => setSignedIn(v === 'in')}
              note={signedIn ? `Seen as ${VIEWER.label}` : 'Signed out — no “like you” reasons'}
            />
        </div>
      </div>

      <div className={shell.members}>
        {/* Production's rail, as on the live Members / Teams pages (user ask,
            2026-12-09). Collections stay in the pills, not the rail. */}
        <aside className={clsx(shell.members__left, shell.members__left__filterweb, s.rail)}>
          <div className={s.railInner}>{cfg.filters(pick)}</div>
        </aside>

        <div className={clsx(shell.members__right, s.shrink)}>
          <div className={clsx(shell.members__right__content, s.shrink)}>
            <div className={shell.members__right__toolbar}>
              <div className={mp.toolbarInner}>
                <div className={mp.toolbarLeft}>
                  <div className={mp.title}>
                    <span className={mp.titleText}>{cfg.title}</span>
                    <span className={mp.titleCount}>({list.length})</span>
                  </div>
                  <div className={clsx(mp.search, s.search)}>
                    <SearchIcon />
                    <input
                      className={mp.searchInput}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={cfg.searchPlaceholder}
                    />
                  </div>
                </div>
                <div className={mp.toolbarRight}>
                  <SortDropdown
                    sortByLabel="Sort by:"
                    options={SORT_OPTIONS}
                    currentSort={sort}
                    onSortChange={(v) => setSort(v as Sort)}
                  />
                </div>
              </div>
            </div>

            <div ref={bodyRef} className={clsx(shell.members__right__membersList, s.body)}>
              {/* Below 1024 the rail and the toolbar are hidden, so search, filters and
                  sort live here, as production's own phone bar (standup 2026-12-28). */}
              <div className={s.phoneSearch}>
                <div className={clsx(mp.search, s.search)}>
                  <SearchIcon />
                  <input
                    className={mp.searchInput}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={cfg.searchPlaceholder}
                    aria-label={cfg.searchPlaceholder}
                  />
                </div>
              </div>
              <MobileFilterWrapper
                filterCount={filter.count}
                currentSort={sort}
                sortOptions={SORT_OPTIONS}
                sortByLabel="Sort by:"
                onSortChange={(v) => setSort(v as Sort)}
                onClearFilters={filter.clear}
                renderFilter={(onClose) => cfg.filters(pick, onClose)}
              />

              <div className={s.pillRow} role="group" aria-label={option === 'tiers' ? 'Tier' : 'Collection'}>
                {pills.map((p) => {
                  const on = pick === p.key;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      aria-pressed={on}
                      className={clsx(news.cat, s.pill)}
                      // Pressing the active pill again goes back to All (Home's pills do the same).
                      onClick={() => setPick(on && p.key !== ALL ? ALL : p.key)}
                    >
                      {p.label}
                      {p.key !== ALL && <span className={s.pillCount}>{countOf(p.key)}</span>}
                    </button>
                  );
                })}
              </div>

              {/* Above everything it changes, so a press never moves it. */}
              {quick && showQuick && (
                <div className={clsx(s.pillRow, s.quickRow)} role="group" aria-labelledby="directory-quick-label">
                  <span id="directory-quick-label" className={s.quickLabel}>
                    {quick.label}:
                  </span>
                  {quickPills.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      aria-pressed={p.on}
                      className={clsx(news.cat, s.pill, s.quickPill)}
                      onClick={() => quick.toggle(p.value)}
                    >
                      {p.value}
                      {/* On, the count gives its place to a ✕: the pill is its own
                          applied filter, and its width never changes on a press. */}
                      <span className={s.quickEnd}>
                        <span className={s.pillCount}>{p.count}</span>
                        {p.on && <CloseIcon width={12} height={12} className={s.quickX} />}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* A name typed in search, or a list another page sent, already knows its team. */}
              {pick === ALL && !q && !linked && cfg.renderNews?.(list)}

              {atRest && (
                <div className={s.collections}>
                  {collectionCards.map((c, i) => {
                    const rows = cfg.items.filter((x) => inPick(x, c.key)).sort(byDefault);
                    return (
                      <CollectionCard
                        key={c.key}
                        seed={`${cfg.noun}-${c.key}`}
                        tone={i}
                        title={c.label}
                        count={rows.length}
                        onSeeAll={() => choose(c.key)}
                      >
                        {rows.slice(0, PER_CARD).map((x) => {
                          const r = cfg.row(x);
                          return (
                            <Link key={cfg.idOf(x)} href={cfg.href} className={s.person}>
                              <img
                                src={r.image}
                                alt=""
                                width={32}
                                height={32}
                                className={clsx(s.personImage, r.square && s.personImageSquare)}
                              />
                              <span className={s.personText}>
                                <span className={s.personName}>{r.name}</span>
                                <span className={s.personSub}>{r.sub}</span>
                              </span>
                            </Link>
                          );
                        })}
                      </CollectionCard>
                    );
                  })}
                </div>
              )}

              {/* A chosen pill: what the group is made of. The group's own cover
                  comes along as a small tile, so the card just pressed and this
                  header read as one thing. */}
              {pick !== ALL &&
                pickedPill &&
                (() => {
                  const sum = cfg.summarize(
                    cfg.items.filter((x) => inPick(x, pick)),
                    pick,
                  );
                  const cardIndex = collectionCards.findIndex((c) => c.key === pick);
                  return (
                    <section className={s.summary} aria-label={`About ${pickedPill.label}`}>
                      {/* Redone 2026-12-09 from Mobbin references (Klaviyo's
                          overview, SoundCloud's stat strip, Copilot Money's
                          category bars): totals as figures, not a sentence.
                          The breakdown lists under them were removed
                          (review, 2026-12-10). 2026-12-28: tile and name lead
                          (Qatalog, X communities), figures in even columns
                          across the rest (Time2book), so no gap in the middle. */}
                      <div className={s.summaryHead}>
                        <div className={s.summaryIdentity}>
                          <div className={s.summaryTile}>
                            <AbstractArt
                              tile
                              seed={`${cfg.noun}-${pick}`}
                              // A group with no card of its own takes the next tone along.
                              tone={cardIndex < 0 ? collectionCards.length : cardIndex}
                              className={s.summaryArt}
                            />
                          </div>
                          <h2 className={s.summaryTitle}>{pickedPill.label}</h2>
                        </div>
                        <div className={s.summaryStats}>
                          {/* A zero total says nothing, so it is left out. */}
                          {sum.stats
                            .filter((t) => t.value > 0)
                            .map((t) => {
                              const on = !!t.filter && filter.get(t.filter) === 'true';
                              // The figure and its label are one press; the label wears
                              // the brand so a figure that acts looks like it does.
                              const body = (
                                <>
                                  <span className={clsx(s.summaryFigure, on && s.summaryFigureOn)}>{t.value}</span>
                                  <span className={clsx(s.summaryStatLabel, (t.href || t.filter) && s.summaryStatAction)}>
                                    {on && <CheckIcon />}
                                    {t.label}
                                    {t.href && <ArrowRight />}
                                  </span>
                                </>
                              );
                              return (
                                <div key={t.label} className={s.summaryStat}>
                                  {t.href ? (
                                    <Link href={t.href} className={s.summaryPress}>
                                      {body}
                                    </Link>
                                  ) : t.filter ? (
                                    <button
                                      type="button"
                                      aria-pressed={on}
                                      className={s.summaryPress}
                                      onClick={() => filter.set(t.filter!, on ? undefined : 'true')}
                                    >
                                      {body}
                                    </button>
                                  ) : (
                                    body
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    </section>
                  );
                })()}

              {/* In a chosen group the group's own header comes first, then its news. */}
              {pick !== ALL && !q && !linked && cfg.renderNews?.(list)}

              {(chips.length > 0 || pick !== ALL) && (
                <AppliedFiltersBar count={countText} chips={chips} onClearAll={clearChips} />
              )}

              {list.length === 0 ? (
                <div className={mp.empty}>
                  <span className={mp.emptyTitle}>No {cfg.noun} found</span>
                  <span className={mp.emptyText}>Try a different search term or clear a filter.</span>
                </div>
              ) : groups ? (
                [...groups.titles, undefined].map((title) => {
                  const rows = list.filter((x) => groups.of(x) === title);
                  if (!rows.length) return null;
                  return (
                    <GroupSection
                      key={title ?? 'other'}
                      title={title ?? 'Other'}
                      // "No focus area" isn't something the rail can filter by, so Other shows in full.
                      onSeeAll={title ? () => openGroup(title) : undefined}
                    >
                      {cards(rows, true)}
                    </GroupSection>
                  );
                })
              ) : grouped ? (
                tiers.map((t) => {
                  const rows = list.filter((x) => cfg.tierOf(x, ctx) === t);
                  if (!rows.length) return null;
                  return (
                    <section key={t} className={s.tier}>
                      <h2 className={s.tierTitle}>
                        {cfg.tierTitle[t]} <span className={s.sectionCount}>{rows.length}</span>
                      </h2>
                      <div className={clsx(grid.grid, s.sectionGrid)}>{cards(rows)}</div>
                    </section>
                  );
                })
              ) : (
                <section className={s.tier}>
                  {atRest && (
                    <h2 className={s.tierTitle}>
                      All {cfg.noun} <span className={s.sectionCount}>{list.length}</span>
                    </h2>
                  )}
                  <div className={clsx(grid.grid, s.sectionGrid)}>{cards(list)}</div>
                </section>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Rows of cards a group shows before See all. */
const GROUP_ROWS = 2;

/**
 * One focus area of a collection: name, count, and two full rows of cards at
 * whatever width the grid has. See all appears only when something is held back.
 */
function GroupSection({
  title,
  onSeeAll,
  children,
}: {
  title: string;
  onSeeAll?: () => void;
  children: ReactNode[];
}) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(3);
  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const measure = () => setColumns(getComputedStyle(el).gridTemplateColumns.split(' ').length);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const cut = !!onSeeAll && children.length > columns * GROUP_ROWS;

  return (
    <section className={s.tier} aria-label={title}>
      <div className={s.groupHead}>
        <h2 className={s.tierTitle}>
          {title} <span className={s.sectionCount}>{children.length}</span>
        </h2>
        {cut && (
          <button type="button" className={s.seeAll} onClick={onSeeAll} aria-label={`See all ${title}, ${children.length}`}>
            See all
            <ArrowRight />
          </button>
        )}
      </div>
      <div ref={gridRef} className={clsx(grid.grid, s.sectionGrid)}>
        {cut ? children.slice(0, columns * GROUP_ROWS) : children}
      </div>
    </section>
  );
}

function CollectionCard({
  seed,
  tone,
  title,
  count,
  onSeeAll,
  children,
}: {
  seed: string;
  tone: number;
  title: string;
  count: number;
  onSeeAll: () => void;
  children: ReactNode;
}) {
  return (
    // A press anywhere on the card opens the collection (user, 2026-12-09: the
    // whole card hovers, not only its glass). The people rows are links or
    // buttons of their own, so a press on one is left to it. Keyboard users get
    // the See all button; the section's click is the pointer's shortcut.
    <section
      className={s.card}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('a, button')) return;
        onSeeAll();
      }}
    >
      {/* The cover carries the heading: title and description on a frosted
          panel bottom left, See all on its own frosted pill bottom right, so
          the shapes stay visible between them. */}
      <div className={s.cardCover}>
        <AbstractArt seed={seed} tone={tone} className={s.cardArt} />
        <div className={s.coverHeader}>
          <div className={clsx(s.cardHeading, s.coverPanel)}>
            <h2 className={s.cardTitle}>
              {title} <span className={s.sectionCount}>{count}</span>
            </h2>
          </div>
          {/* The card's named target, for keyboard and screen readers. */}
          <button
            type="button"
            className={clsx(s.seeAll, s.cardTarget, s.coverPill)}
            onClick={onSeeAll}
            aria-label={`Open ${title}, ${count}`}
          >
            See all
            <ArrowRight />
          </button>
        </div>
      </div>
      <div className={s.cardBody}>
        <div className={s.people}>{children}</div>
      </div>
    </section>
  );
}

const ArrowRight = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M3 8h10M9 4l4 4-4 4"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const CheckIcon = () => (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="m3 8.5 3 3 7-7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }} aria-hidden="true">
    <path
      d="M7.333 12.667A5.333 5.333 0 1 0 7.333 2a5.333 5.333 0 0 0 0 10.667ZM14 14l-2.9-2.9"
      stroke="var(--foreground-neutral-tertiary, #8897ae)"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
