'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import { SearchInput } from '@/components/common/filters/SearchInput';
import { SpvNavBar } from '../spv-spotlight/SpvNavBar';
import bannerStyles from '@/prototypes/components/PrototypeBanner/PrototypeBanner.module.scss';
import { type FocusArea, type UpdateType, milestones, networkContext, updateTypes } from './content';
import { recap } from './recapData';
import s from './PortfolioRecap.module.scss';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (iso: string) => {
  const [, m, d] = iso.split('-');
  return `${MONTHS[Number(m) - 1]} ${Number(d)}`;
};
const fmt = (n: number) => n.toLocaleString('en-US');

const TOPICS: FocusArea[] = ['AI & Robotics', 'Economies & Governance', 'Digital Human Rights'];
const STAGE_ORDER = ['Pre-seed', 'Seed', 'Series A', 'Series B', 'Series C', 'Series D', 'Unknown'];
const FOCUS_AREAS: FocusArea[] = ['AI & Robotics', 'Digital Human Rights', 'Economies & Governance', 'Neurotech'];
const companies = recap.companies;
const KIND_VARIANT = { Capital: 'warning', Launch: 'success', Partnership: 'brand', Gathering: 'default' } as const;
const PAGE = 12;

/**
 * LAB-3261. The year-end portfolio recap as one chromeless page in the SPV
 * Spotlight family: a plain top bar with the wordmark and no navigation,
 * a one-line lede, real public milestones (not a ranking), network context
 * outside the portfolio totals, public updates by type and the full portfolio
 * grid. Figures and the grid come from the shared recap snapshot in recapData.ts.
 */
export default function PortfolioRecapPrototype() {
  const [topic, setTopic] = useState<FocusArea | ''>('');
  const [type, setType] = useState<UpdateType | ''>('');
  const [query, setQuery] = useState('');
  const [focus, setFocus] = useState<FocusArea | 'none' | ''>('');
  const bannerText = useBannerText();
  const [industry, setIndustry] = useState('');
  const [stage, setStage] = useState('');
  const [shown, setShown] = useState(PAGE);

  const industries = useMemo(() => {
    const counts = new Map<string, number>();
    companies.forEach((c) => c.industries.forEach((i) => counts.set(i, (counts.get(i) ?? 0) + 1)));
    return Array.from(counts.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companies
      .filter(
        (c) =>
          (!q || `${c.name} ${c.oneLiner} ${c.industries.join(' ')}`.toLowerCase().includes(q)) &&
          (!focus || (focus === 'none' ? c.focus.length === 0 : c.focus.includes(focus))) &&
          (!industry || c.industries.includes(industry)) &&
          (!stage || c.stage === stage),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [query, focus, industry, stage]);

  const filtered = Boolean(query || focus || industry || stage);
  const resetPage = () => setShown(PAGE);
  const clearAll = () => {
    setQuery('');
    setFocus('');
    setIndustry('');
    setStage('');
    resetPage();
  };

  const stories = milestones.filter((m) => !topic || m.topic === topic);
  const pct = Math.round((100 * recap.withUpdate) / recap.portfolio);
  const stages = STAGE_ORDER.filter((st) => companies.some((c) => c.stage === st));

  return (
    <div className={s.root}>
      <SpvNavBar label="2026 portfolio review" />

      <main className={s.page}>
        {/* Lead */}
        <section className={s.lead} aria-labelledby="recap-title">
          <p className={s.kicker}>Protocol Labs portfolio · 2026</p>
          <h1 id="recap-title" className={s.leadTitle}>
            {recap.withUpdate} of {recap.portfolio} portfolio companies had at least one tracked public update in 2026.
          </h1>
          <div className={s.figure}>
            <div className={s.figureNum}>
              <span className={s.big}>{recap.withUpdate}</span>
              <span className={s.of}>of {recap.portfolio}</span>
            </div>
            <div className={s.figureBody}>
              <div
                className={s.dots}
                role="img"
                aria-label={`${recap.withUpdate} of ${recap.portfolio} companies, ${pct} percent`}
              >
                {Array.from({ length: recap.portfolio }, (_, i) => (
                  <i key={i} className={clsx(i < recap.withUpdate && s.dotOn)} />
                ))}
              </div>
              <dl className={s.facts}>
                <div>
                  <dt>{fmt(recap.updates)}</dt>
                  <dd>{recap.updatesLabel}</dd>
                </div>
                <div>
                  <dt>{recap.withNonSocial}</dt>
                  <dd>companies with an update beyond social posts</dd>
                </div>
                <div>
                  <dt>{fmt(recap.typeTotals.code)}</dt>
                  <dd>code releases, new repos and packages</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* Milestones */}
        <section className={s.sec} aria-labelledby="recap-stories">
          <div className={s.secHead}>
            <p className={s.kicker}>
              <span className={s.num}>01</span>Selected milestones
            </p>
            <h2 id="recap-stories" className={s.h2}>
              Selected milestones through {recap.throughLabel}.
            </h2>
            <p className={s.lede}>
              These are examples, not a ranking. Each one links to an announcement or news report. Select a topic to
              narrow the list.
            </p>
          </div>
          <div className={s.chips} role="group" aria-label="Filter milestones by topic">
            {(['', ...TOPICS] as (FocusArea | '')[]).map((t) => (
              <button
                key={t || 'all'}
                type="button"
                className={s.chip}
                aria-pressed={topic === t}
                onClick={() => setTopic(t)}
              >
                {t || 'All topics'}
                <span className={s.chipCount}>
                  {t ? milestones.filter((m) => m.topic === t).length : milestones.length}
                </span>
              </button>
            ))}
          </div>
          <ol className={s.stories}>
            {stories.map((m) => (
              <li key={`${m.company}-${m.date}`} className={s.story}>
                <div className={s.storyMeta}>
                  <time dateTime={m.date}>{fmtDate(m.date)}</time>
                  <Badge variant={KIND_VARIANT[m.kind]}>{m.kind}</Badge>
                </div>
                <div className={s.storyBody}>
                  <p className={s.storyCo}>{m.company}</p>
                  <h3 className={s.storyTitle}>{m.headline}</h3>
                  <p className={s.storyText}>{m.body}</p>
                  <p className={s.storySrc}>
                    {m.sources.map((src) => (
                      <a key={src.url} href={src.url} target="_blank" rel="noopener noreferrer">
                        {src.label} ↗
                      </a>
                    ))}
                  </p>
                </div>
                <p className={s.storyTopic}>{m.topic}</p>
              </li>
            ))}
          </ol>
          <aside className={s.context} aria-labelledby="recap-context">
            <h3 id="recap-context" className={s.contextTitle}>
              Beyond the portfolio: network milestones
            </h3>
            <ul>
              {networkContext.map((c) => (
                <li key={c.title}>
                  <b>{c.title}</b> {c.body}{' '}
                  <a href={c.source.url} target="_blank" rel="noopener noreferrer">
                    {c.source.label} ↗
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        </section>

        {/* Shape of the record */}
        <section className={s.sec} aria-labelledby="recap-record">
          <div className={s.secHead}>
            <p className={s.kicker}>
              <span className={s.num}>02</span>Public updates by type
            </p>
            <h2 id="recap-record" className={s.h2}>
              The shape of the public record.
            </h2>
            <p className={s.lede}>{recap.typesLede}</p>
          </div>
          <div className={s.types} role="group" aria-label="Update types">
            {updateTypes.map((t) => (
              <button
                key={t.key}
                type="button"
                className={clsx(s.type, s[`t_${t.key}`])}
                aria-pressed={type === t.key}
                onClick={() => setType((cur) => (cur === t.key ? '' : t.key))}
              >
                <span className={s.typeV}>{fmt(recap.typeTotals[t.key])}</span>
                <span className={s.typeL}>{t.label}</span>
                <span className={s.typeS}>{t.sub}</span>
              </button>
            ))}
          </div>
          <figure className={s.panel}>
            <figcaption>
              <h3 className={s.h3}>Updates by month</h3>
              <p className={s.caption}>
                {type
                  ? `${updateTypes.find((t) => t.key === type)?.label} only. Select the type again to show all rows.`
                  : 'Shade is relative within each row. Select a type above to focus one row.'}{' '}
                November is a partial month.
              </p>
            </figcaption>
            <Heatmap only={type} />
          </figure>
        </section>

        {/* Portfolio grid */}
        <section id="recap-portfolio" className={s.sec} aria-labelledby="recap-grid">
          <div className={s.secHead}>
            <p className={s.kicker}>
              <span className={s.num}>03</span>The full portfolio
            </p>
            <h2 id="recap-grid" className={s.h2}>
              All companies, one grid.
            </h2>
            <p className={s.lede}>
              Search by name, description or industry. The number on each card is its count of tracked public updates in
              the snapshot. It is not a score.
            </p>
          </div>
          <div className={s.filters} role="search">
            <label className={clsx(s.field, s.fieldQ)}>
              <span className={s.fieldLab}>Search</span>
              <SearchInput
                value={query}
                onChange={(v) => {
                  setQuery(v);
                  resetPage();
                }}
                placeholder={`Search ${companies.length} companies`}
              />
            </label>
            <label className={s.field}>
              <span className={s.fieldLab}>Focus area</span>
              <select
                value={focus}
                onChange={(e) => {
                  setFocus(e.target.value as FocusArea | 'none' | '');
                  resetPage();
                }}
              >
                <option value="">All focus areas</option>
                {FOCUS_AREAS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
                <option value="none">No focus area</option>
              </select>
            </label>
            <label className={s.field}>
              <span className={s.fieldLab}>Industry</span>
              <select
                value={industry}
                onChange={(e) => {
                  setIndustry(e.target.value);
                  resetPage();
                }}
              >
                <option value="">All industries</option>
                {industries.map(([i, n]) => (
                  <option key={i} value={i}>
                    {i} ({n})
                  </option>
                ))}
              </select>
            </label>
            <label className={s.field}>
              <span className={s.fieldLab}>Stage</span>
              <select
                value={stage}
                onChange={(e) => {
                  setStage(e.target.value);
                  resetPage();
                }}
              >
                <option value="">All stages</option>
                {stages.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className={s.countRow}>
            <p className={s.count} aria-live="polite">
              {results.length === companies.length
                ? `Showing all ${companies.length} companies, A to Z`
                : `${results.length} of ${companies.length} companies match`}
            </p>
            {filtered && (
              <button type="button" className={s.reset} onClick={clearAll}>
                Clear filters
              </button>
            )}
          </div>
          {results.length ? (
            <ul className={s.grid}>
              {results.slice(0, shown).map((c) => (
                <li key={c.name} className={s.co}>
                  <div className={s.coTop}>
                    <span className={s.logo} aria-hidden>
                      {c.name.charAt(0)}
                    </span>
                    <div className={s.coId}>
                      <p className={s.coName}>
                        {c.site ? (
                          <a href={c.site} target="_blank" rel="noopener noreferrer">
                            {c.name}
                          </a>
                        ) : (
                          c.name
                        )}
                      </p>
                      <p className={s.coLoc}>
                        {[c.location, c.founded && `Founded ${c.founded}`].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>
                  <p className={s.coDesc}>{c.oneLiner || 'No description on file.'}</p>
                  <p className={s.coAct}>
                    <b>{c.updates}</b> tracked update{c.updates === 1 ? '' : 's'}
                  </p>
                  <p className={s.coTags}>
                    <Badge variant="brand">{c.stage}</Badge>
                    {c.industries.slice(0, 2).map((i) => (
                      <Badge key={i}>{i}</Badge>
                    ))}
                    {c.discontinued && <Badge variant="default">Discontinued</Badge>}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No companies match" description="Clear a filter to see more companies." />
          )}
          {results.length > shown && (
            <button type="button" className={s.more} onClick={() => setShown((n) => n + PAGE)}>
              Show {Math.min(PAGE, results.length - shown)} more ({results.length - shown} left)
            </button>
          )}
        </section>

        {/* Method */}
        <section className={s.sec} aria-labelledby="recap-method">
          <div className={s.secHead}>
            <p className={s.kicker}>
              <span className={s.num}>04</span>Coverage and method
            </p>
            <h2 id="recap-method" className={s.h2}>
              What these numbers can and cannot say.
            </h2>
          </div>
          <div className={s.notes}>
            {recap.notes.map((n) => (
              <div key={n.title} className={s.note}>
                <h3>{n.title}</h3>
                <p>{n.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      {bannerText}
    </div>
  );
}

const ORDER: UpdateType[] = ['press', 'social', 'code', 'hiring', 'partnerships', 'events'];

function Heatmap({ only }: { only: UpdateType | '' }) {
  const rows = only ? [only] : ORDER;
  const labW = 150;
  const cw = 44;
  const ch = 34;
  const gap = 4;
  const top = 22;
  const W = labW + recap.months.length * (cw + gap);
  const H = top + rows.length * (ch + gap) + 4;
  const label = (k: UpdateType) => updateTypes.find((t) => t.key === k)?.label ?? k;
  return (
    <div className={s.scrollX}>
      <svg
        className={s.heat}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Tracked updates per month${only ? `, ${label(only)}` : ', by type'}`}
      >
        {recap.months.map((m, j) => (
          <text key={m} className={s.ax} x={labW + j * (cw + gap) + cw / 2} y={13} textAnchor="middle">
            {m}
          </text>
        ))}
        {rows.map((k, i) => {
          const vals = recap.monthly[k];
          const max = Math.max(...vals) || 1;
          const y = top + i * (ch + gap);
          return (
            <g key={k} className={s[`t_${k}`]}>
              <text className={s.lab} x={0} y={y + ch / 2 + 4}>
                {label(k)}
              </text>
              {vals.map((v, j) => {
                const a = v ? 0.16 + (0.84 * v) / max : 0;
                const x = labW + j * (cw + gap);
                return (
                  <g key={j}>
                    <rect
                      className={v ? s.cell : s.cellEmpty}
                      x={x}
                      y={y}
                      width={cw}
                      height={ch}
                      rx={4}
                      fillOpacity={v ? a.toFixed(2) : 1}
                    >
                      <title>{`${label(k)}, ${recap.months[j]}: ${v}`}</title>
                    </rect>
                    {v > 0 && (
                      <text
                        className={clsx(s.val, a > 0.55 && s.valInv)}
                        x={x + cw / 2}
                        y={y + ch / 2 + 4}
                        textAnchor="middle"
                      >
                        {v}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const BANNER_TEXT = (
  <>
    Previewing <strong>LAB-3261 2026 portfolio review</strong>: a static recap, not connected to production.
  </>
);

/**
 * The shared prototype banner says "mocked data only". This page shows a static
 * recap snapshot, so it swaps that sentence for an accurate one while the page
 * is open and puts the original back on leave. Shared files stay unchanged.
 */
function useBannerText() {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const text = document.querySelector<HTMLElement>(
      `.${CSS.escape(bannerStyles.banner)} .${CSS.escape(bannerStyles.text)}`,
    );
    if (!text) return;
    const own = document.createElement('p');
    own.className = bannerStyles.text;
    text.style.display = 'none';
    text.after(own);
    setSlot(own);
    return () => {
      own.remove();
      text.style.display = '';
      setSlot(null);
    };
  }, []);
  return slot ? createPortal(BANNER_TEXT, slot) : null;
}
