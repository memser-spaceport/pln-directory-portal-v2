'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import clsx from 'clsx';

import { Badge } from '@/components/common/Badge';
import { SortDropdown } from '@/components/common/filters/SortDropdown';
import { FilterSection } from '@/components/common/filters/FilterSection';
import { Checkbox } from '@/components/common/Checkbox';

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
// The events redesign's focus-area dot, so an area is one colour on both surfaces.
import { FocusDot } from '../events-page-redesign/FocusColor';
import { FOCUS_COLORS } from '../events-page-redesign/mocks';
import { NEW_WINDOW_DAYS, TIERS, type Collection, type Tier } from './mocks';

type Sort = 'impact' | 'recent' | 'asc' | 'desc';
type Option = 'impact' | 'collections';

const SORT_OPTIONS = [
  { value: 'impact', label: 'Impact' },
  { value: 'recent', label: 'Recently joined' },
  { value: 'asc', label: 'A-Z (Ascending)' },
  { value: 'desc', label: 'Z-A (Descending)' },
];

const OPTIONS: { value: Option; label: string }[] = [
  { value: 'impact', label: 'A · Impact order' },
  { value: 'collections', label: 'B · Collections' },
];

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

export interface Summary {
  stats: string[];
  groups: { title: string; items: { label: string; count: number }[] }[];
}

/**
 * A summary badge's dot. Focus areas use their colour code from the events
 * redesign. Tags, skills, teams and regions have none, so each label takes a
 * fixed colour from the same palette: the same word is always the same colour.
 */
const DOT_PALETTE = ['#7b4dff', '#e0457b', '#0a9952', '#e8890c', '#1b4dff', '#0e9fb8'];
function dotColor(label: string) {
  if (FOCUS_COLORS[label]) return FOCUS_COLORS[label];
  let h = 0;
  for (let i = 0; i < label.length; i++) h = (h * 31 + label.charCodeAt(i)) >>> 0;
  return DOT_PALETTE[h % DOT_PALETTE.length];
}

/** Count values and return the most common first. */
export function topCounts(values: string[], limit = 4) {
  const m = new Map<string, number>();
  values.filter(Boolean).forEach((v) => m.set(v, (m.get(v) ?? 0) + 1));
  return [...m.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([label, count]) => ({ label, count }));
}

export interface DirectoryConfig<T> {
  title: 'Members' | 'Teams';
  /** "members" / "teams". */
  noun: string;
  searchPlaceholder: string;
  items: T[];
  idOf: (x: T) => string;
  nameOf: (x: T) => string;
  matches: (x: T, q: string) => boolean;
  impact: (x: T) => number;
  joinedDaysAgo: (x: T) => number;
  facts: (x: T) => string[];
  /** One person or team inside a collection card. */
  row: (x: T) => { image: string; name: string; sub: string; square?: boolean };
  /** Option A: the impact tier, what each is called, and what the top two mean. */
  tierOf: (x: T) => Tier;
  tierTitle: Record<Tier, string>;
  tierDescription: Record<'priority' | 'portfolio', string>;
  /** Option A's rail filter (role / focus area). */
  group: { title: string; options: readonly string[]; of: (x: T) => string };
  /** Option B: the collections. */
  collections: Collection[];
  inCollection: (x: T, key: string) => boolean;
  /** A second, ordinary filter in both options. */
  extraFilter: { title: string; options: string[]; of: (x: T) => string };
  scenarios: Scenario[];
  /** What a chosen pill's group is made of: totals, then the leading focus areas, tags, teams… */
  summarize: (rows: T[]) => Summary;
  href: string;
  renderCard: (x: T, facts: string[]) => ReactNode;
}

/**
 * Members and Teams, in impact order, with two options to compare:
 *
 *  A · Impact order — pills and cards are the tiers (priority, portfolio); the
 *      grid under them is split by tier.
 *  B · Collections — pills and cards are collections (founders, investors,
 *      researchers, Protocol Labs support); the grid is one ranked list.
 *
 * In both, a pill row under the toolbar chooses what the page shows ("All", a
 * tier or collection, "Joined this month"). On "All" the cards sit above the
 * grid: wide, with an illustrated header and three people across, so they read
 * as a different thing from the member cards under them. The pills replace the
 * rail checkboxes for the same choice — one control, not two.
 *
 * The order is never drawn as a number; each card's fact line gives the working.
 */
export function DirectoryPage<T>(cfg: DirectoryConfig<T>) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [option, setOption] = useState<Option>('impact');
  const [scenario, setScenario] = useState<string | null>(null);
  const [pick, setPick] = useState<string>(ALL);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<Sort>('impact');
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const groupKey = (g: string) => `group:${g}`;
  const extraKey = (o: string) => `extra:${o}`;
  const anyChecked = Object.values(checked).some(Boolean);
  const q = search.trim().toLowerCase();
  const atRest = pick === ALL && !q && !anyChecked && sort === 'impact';

  const byImpact = (a: T, b: T) => cfg.impact(b) - cfg.impact(a);
  const isRecent = (x: T) => cfg.joinedDaysAgo(x) <= NEW_WINDOW_DAYS;

  /** Does x belong to the pill `key` in the current option? */
  const inPick = (x: T, key: string) => {
    if (key === ALL) return true;
    if (key === RECENT) return isRecent(x);
    return option === 'impact' ? cfg.tierOf(x) === key : cfg.inCollection(x, key);
  };

  const list = useMemo(() => {
    const groups = option === 'impact' ? cfg.group.options.filter((g) => checked[groupKey(g)]) : [];
    const extras = cfg.extraFilter.options.filter((o) => checked[extraKey(o)]);
    const rows = cfg.items.filter(
      (x) =>
        inPick(x, pick) &&
        (!q || cfg.matches(x, q)) &&
        (!groups.length || groups.includes(cfg.group.of(x))) &&
        (!extras.length || extras.includes(cfg.extraFilter.of(x))),
    );
    const cmp: Record<Sort, (a: T, b: T) => number> = {
      impact: byImpact,
      recent: (a, b) => cfg.joinedDaysAgo(a) - cfg.joinedDaysAgo(b),
      asc: (a, b) => cfg.nameOf(a).localeCompare(cfg.nameOf(b)),
      desc: (a, b) => cfg.nameOf(b).localeCompare(cfg.nameOf(a)),
    };
    return rows.sort(cmp[pick === RECENT && sort === 'impact' ? 'recent' : sort]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, sort, checked, pick, option]);

  if (!mounted) return <div className={shell.members} />;

  const reset = () => {
    setChecked({});
    setSearch('');
    setSort('impact');
    setPick(ALL);
  };

  /** Play a scenario in an option: what a member would type or press there. */
  const play = (key: string | null, opt: Option) => {
    reset();
    setScenario(key);
    const sc = cfg.scenarios.find((x) => x.key === key);
    if (!sc) return;
    if (opt === 'impact') setSearch(sc.search);
    else {
      setPick(sc.collection);
      if (sc.collectionSearch) setSearch(sc.collectionSearch);
    }
  };

  const switchOption = (opt: Option) => {
    setOption(opt);
    play(scenario, opt);
  };

  // The pills: All, then the tiers (A) or collections (B), then Joined this month.
  const pills: { key: string; label: string; description?: string }[] = [
    { key: ALL, label: 'All' },
    ...(option === 'impact'
      ? TIERS.map((t) => ({
          key: t,
          label: cfg.tierTitle[t],
          description: t === 'other' ? undefined : cfg.tierDescription[t],
        }))
      : cfg.collections.map((c) => ({ key: c.key, label: c.title, description: c.description }))),
    { key: RECENT, label: 'Joined this month', description: `Who joined in the last ${NEW_WINDOW_DAYS} days` },
  ];
  const pickedPill = pills.find((p) => p.key === pick);
  const countOf = (key: string) => cfg.items.filter((x) => inPick(x, key)).length;

  const activeScenario = cfg.scenarios.find((x) => x.key === scenario);
  const scenarioNote = () => {
    if (!activeScenario) return 'Pick a search to see how a member finds someone in each option.';
    const coll = cfg.collections.find((c) => c.key === activeScenario.collection);
    const path =
      option === 'impact'
        ? `Types “${activeScenario.search}” in search`
        : `Presses ${coll?.title}${activeScenario.collectionSearch ? `, types “${activeScenario.collectionSearch}”` : ''}`;
    const first = list[0];
    return first
      ? `${path} → ${list.length} ${list.length === 1 ? cfg.noun.replace(/s$/, '') : cfg.noun}, ${cfg.nameOf(first)} first.`
      : `${path} → nothing found.`;
  };

  const choose = (key: string) => {
    setPick(key);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cards = (rows: T[]) =>
    rows.map((x) => (
      <Link key={cfg.idOf(x)} href={cfg.href} className={clsx(grid.member, s.cardLink)}>
        {cfg.renderCard(x, cfg.facts(x))}
      </Link>
    ));

  // The cards above the grid on "All": every pill but All and Joined this month
  // (and A's "other", which is the rest rather than a list).
  const collectionCards = pills.filter((p) => p.key !== ALL && p.key !== RECENT && p.key !== 'other');

  const filterRow = (key: string, label: string, count: number) => (
    <label key={key} className={mp.filterRow}>
      <Checkbox checked={!!checked[key]} onChange={(v) => setChecked((c) => ({ ...c, [key]: v }))} />
      <span className={mp.filterRowLabel}>{label}</span>
      <span className={s.filterCount}>{count}</span>
    </label>
  );

  const grouped = option === 'impact' && sort === 'impact' && pick === ALL;

  return (
    <div className={s.root}>
      {/* Review band: the two options, and three searches played out in each. */}
      <div className={feed.reviewBand}>
        <div className={feed.reviewRow}>
          <div className={v0.switchBar}>
            <span className={v0.switchLabel}>Option</span>
            <div className={clsx(v0.switch, home.reviewSwitch)} role="tablist" aria-label="Option">
              {OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="tab"
                  aria-selected={option === o.value}
                  className={clsx(v0.switchBtn, option === o.value && v0.switchBtnActive)}
                  onClick={() => switchOption(o.value)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          <div className={v0.switchBar}>
            <span className={v0.switchLabel}>Find</span>
            <div className={clsx(v0.switch, home.reviewSwitch)} role="tablist" aria-label="Find">
              {cfg.scenarios.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  role="tab"
                  aria-selected={scenario === o.key}
                  className={clsx(v0.switchBtn, scenario === o.key && v0.switchBtnActive)}
                  onClick={() => play(scenario === o.key ? null : o.key, option)}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <span className={clsx(v0.switchNote, feed.reviewNote)}>{scenarioNote()}</span>
          </div>
        </div>
      </div>

      <div className={shell.members}>
        <aside className={clsx(shell.members__left, shell.members__left__filterweb, s.rail)}>
          <div className={clsx(mp.filters, s.railInner)}>
            <div className={mp.filtersHeader}>
              <span className={mp.filtersTitle}>Filters</span>
              <button type="button" className={mp.clearAll} onClick={() => play(null, option)}>
                Clear All
              </button>
            </div>
            <div className={mp.filtersBody}>
              {/* B's collections live in the pills, so the rail doesn't repeat them. */}
              {option === 'impact' && (
                <FilterSection title={cfg.group.title}>
                  {cfg.group.options.map((g) =>
                    filterRow(groupKey(g), g, cfg.items.filter((x) => cfg.group.of(x) === g).length),
                  )}
                </FilterSection>
              )}
              <FilterSection title={cfg.extraFilter.title}>
                {cfg.extraFilter.options.map((o) =>
                  filterRow(extraKey(o), o, cfg.items.filter((x) => cfg.extraFilter.of(x) === o).length),
                )}
              </FilterSection>
            </div>
          </div>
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

            <div className={clsx(shell.members__right__membersList, s.body)}>
              <div className={s.pillRow} role="group" aria-label={option === 'impact' ? 'Tier' : 'Collection'}>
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

              {atRest && (
                <div className={s.collections}>
                  {collectionCards.map((c, i) => {
                    const rows = cfg.items.filter((x) => inPick(x, c.key)).sort(byImpact);
                    return (
                      <CollectionCard
                        key={c.key}
                        seed={`${cfg.noun}-${c.key}`}
                        tone={i}
                        title={c.label}
                        description={c.description}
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

              {/* A chosen pill: no cover — the page is already about this group —
                  but what the group is made of: its totals, then the leading
                  focus areas, tags, teams or skills, most common first. */}
              {pick !== ALL &&
                pickedPill &&
                (() => {
                  const sum = cfg.summarize(cfg.items.filter((x) => inPick(x, pick)));
                  return (
                    <section className={s.summary} aria-label={`About ${pickedPill.label}`}>
                      <div className={s.cardHeading}>
                        <h2 className={s.cardTitle}>{pickedPill.label}</h2>
                        {pickedPill.description && <p className={s.cardDescription}>{pickedPill.description}</p>}
                      </div>
                      <p className={s.summaryStats}>
                        {/* A zero total says nothing, so it is left out. */}
                        {sum.stats.filter((t) => !t.startsWith('0 ')).map((t, i) => (
                          <span key={t}>
                            {i > 0 && (
                              <span className={s.factDot} aria-hidden="true">
                                ·
                              </span>
                            )}
                            {t}
                          </span>
                        ))}
                      </p>
                      <dl className={s.summaryGroups}>
                        {sum.groups
                          .filter((g) => g.items.length)
                          .map((g) => (
                            <div key={g.title} className={s.summaryGroup}>
                              <dt className={s.summaryLabel}>{g.title}</dt>
                              <dd className={s.summaryItems}>
                                {g.items.map((it) => (
                                  <Badge key={it.label} noBorder className={s.summaryBadge}>
                                    <FocusDot color={dotColor(it.label)} className={s.summaryDot} />
                                    {it.label}
                                    <span className={s.summaryCount}>{it.count}</span>
                                  </Badge>
                                ))}
                              </dd>
                            </div>
                          ))}
                      </dl>
                    </section>
                  );
                })()}

              {list.length === 0 ? (
                <div className={mp.empty}>
                  <span className={mp.emptyTitle}>No {cfg.noun} found</span>
                  <span className={mp.emptyText}>Try a different search term or clear a filter.</span>
                </div>
              ) : grouped ? (
                TIERS.map((t) => {
                  const rows = list.filter((x) => cfg.tierOf(x) === t);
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

function CollectionCard({
  seed,
  tone,
  title,
  description,
  count,
  onSeeAll,
  children,
}: {
  seed: string;
  tone: number;
  title: string;
  description?: string;
  count: number;
  onSeeAll: () => void;
  children: ReactNode;
}) {
  return (
    <section className={s.card}>
      <div className={s.cardCover}>
        <AbstractArt seed={seed} tone={tone} className={s.cardArt} />
      </div>
      <div className={s.cardBody}>
        <div className={s.cardHeader}>
          <div className={s.cardHeading}>
            <h2 className={s.cardTitle}>
              {title} <span className={s.sectionCount}>{count}</span>
            </h2>
            {description && <p className={s.cardDescription}>{description}</p>}
          </div>
          {/* The card's one target: its ::after stretches over the whole card, so a
              press anywhere opens the collection. The people inside sit above it
              and stay links to their own profiles. */}
          <button
            type="button"
            className={clsx(s.seeAll, s.cardTarget)}
            onClick={onSeeAll}
            aria-label={`Open ${title}, ${count}`}
          >
            See all
            <ArrowRight />
          </button>
        </div>
        <div className={s.people}>{children}</div>
      </div>
    </section>
  );
}

const ArrowRight = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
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
