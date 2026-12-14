'use client';

/*
 * All researchers: the production members directory, for researchers.
 *
 * Reuse map (the same pieces researcher-directory v1 uses):
 * - Page shell   → @/app/members/(members-page)/@content/page.module.scss (left rail, toolbar, list)
 * - Filter rail  → FilterSection + Checkbox (@/components/common/...)
 * - Sort         → SortDropdown (@/components/common/filters/SortDropdown)
 * - Grid + card  → MemberInfiniteList.module.scss + MemberCard.module.scss (production member grid card),
 *                  with topics and recency under the location, as v1 has them
 * - Topic tags   → Tag (@/components/ui/Tag); a tag click adds that topic to the filter
 * - Avatar       → the researcher's photo, else useDefaultAvatar (production fallback)
 * Deviation: the card opens the profile drawer in place instead of linking to a profile page.
 */

import React, { useMemo, useState } from 'react';
import clsx from 'clsx';

import { FilterSection } from '@/components/common/filters/FilterSection';
import { SortDropdown } from '@/components/common/filters/SortDropdown';
import { Checkbox } from '@/components/common/Checkbox';
import { Tag } from '@/components/ui/Tag';
import { useDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { ChevronIcon } from '@/components/page/spv-spotlight/icons';

import shell from '@/app/members/(members-page)/@content/page.module.scss';
import grid from '@/components/page/members/MemberInfiniteList/MemberInfiniteList.module.scss';
import card from '@/components/page/members/MemberCard/MemberCard.module.scss';

import { FOCUS_AREAS, formatUpdated, type FocusKey, type Researcher, type WorkKind } from './mocks';
import s from './ResearcherRegistry.module.scss';

const SORT_OPTIONS = [
  { value: 'recent', label: 'Recently updated' },
  { value: 'name', label: 'Name (A–Z)' },
];
/** While searching, Best match leads: a name or topic hit beats one buried in a summary. */
const SEARCH_SORT_OPTIONS = [{ value: 'best', label: 'Best match' }, ...SORT_OPTIONS];

/** Lower is better: where the search text was found. */
function matchRank(r: Researcher, q: string): number {
  const has = (v?: string) => !!v && v.toLowerCase().includes(q);
  if (has(r.name)) return 0;
  if (r.topics.some(has)) return 1;
  if (has(r.affiliation) || has(r.role)) return 2;
  if (has(r.current.title)) return 3;
  return 4;
}

const WORK_KINDS: WorkKind[] = ['Paper', 'Preprint', 'Technical note', 'Code', 'Dataset'];
const MAX_CARD_TOPICS = 2;

type Filters = { focus: FocusKey[]; topics: string[]; labs: string[]; works: WorkKind[] };
const EMPTY: Filters = { focus: [], topics: [], labs: [], works: [] };

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
const uniqueSorted = (values: (string | undefined)[]) =>
  Array.from(new Set(values.filter((v): v is string => !!v))).sort((a, b) => a.localeCompare(b));

type Props = {
  people: Researcher[];
  /** Set when a landing focus card opened this page. */
  initialFocus: FocusKey | null;
  /** Set when a discussed topic on the landing opened this page. */
  initialTopic?: string | null;
  /** Set when the hero search opened this page. */
  initialSearch?: string;
  onOpen: (id: string) => void;
  onBack: () => void;
};

export const AllResearchersView = ({ people, initialFocus, initialTopic, initialSearch = '', onOpen, onBack }: Props) => {
  const [search, setSearch] = useState(initialSearch);
  /** Null until the member picks a sort: then Best match while searching, else Recently updated. */
  const [sortChoice, setSortChoice] = useState<string | null>(null);
  const query = search.trim().toLowerCase();
  const sort = sortChoice === 'best' && !query ? 'recent' : (sortChoice ?? (query ? 'best' : 'recent'));
  const [filters, setFilters] = useState<Filters>({
    ...EMPTY,
    focus: initialFocus ? [initialFocus] : [],
    topics: initialTopic ? [initialTopic] : [],
  });

  const topics = useMemo(() => uniqueSorted(people.flatMap((p) => p.topics)), [people]);
  const labs = useMemo(() => uniqueSorted(people.map((p) => p.affiliation)), [people]);
  const count = (pred: (p: Researcher) => boolean) => people.filter(pred).length;

  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    return people
      .filter((r) => {
        if (q) {
          const hay = [r.name, r.affiliation, r.role, r.current.title, r.current.summary, ...r.topics].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        // Within a group: any match. Across groups: all must match.
        if (filters.focus.length && !filters.focus.includes(r.focus)) return false;
        if (filters.topics.length && !filters.topics.some((t) => r.topics.includes(t))) return false;
        if (filters.labs.length && !(r.affiliation && filters.labs.includes(r.affiliation))) return false;
        if (filters.works.length && !r.works.some((w) => filters.works.includes(w.kind))) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.isYou) return -1;
        if (b.isYou) return 1;
        if (sort === 'name') return a.name.localeCompare(b.name);
        if (sort === 'best') {
          const d = matchRank(a, q) - matchRank(b, q);
          if (d) return d;
        }
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [people, search, sort, filters]);

  const activeCount = filters.focus.length + filters.topics.length + filters.labs.length + filters.works.length;
  const addTopic = (t: string) => setFilters((f) => (f.topics.includes(t) ? f : { ...f, topics: [...f.topics, t] }));

  return (
    <div className={clsx(shell.members, s.dir)}>
      <aside className={clsx(shell.members__left, shell.members__left__filterweb, s.dirRail)} aria-label="Filters">
        <div className={s.dirFilters}>
          <div className={s.dirFiltersHeader}>
            <span className={s.dirFiltersTitle}>Filters</span>
            {activeCount > 0 && (
              <button type="button" className={s.dirClear} onClick={() => setFilters(EMPTY)}>
                Clear all ({activeCount})
              </button>
            )}
          </div>
          <div className={s.dirFiltersBody}>
            <FilterSection title="Focus area">
              {FOCUS_AREAS.map((f) => (
                <CheckRow
                  key={f.key}
                  label={f.label}
                  count={count((p) => p.focus === f.key)}
                  checked={filters.focus.includes(f.key)}
                  onChange={() => setFilters((x) => ({ ...x, focus: toggle(x.focus, f.key) }))}
                />
              ))}
            </FilterSection>
            <FilterSection title="Topics">
              {topics.map((t) => (
                <CheckRow
                  key={t}
                  label={t}
                  count={count((p) => p.topics.includes(t))}
                  checked={filters.topics.includes(t)}
                  onChange={() => setFilters((x) => ({ ...x, topics: toggle(x.topics, t) }))}
                />
              ))}
            </FilterSection>
            <FilterSection title="Affiliation">
              {labs.map((l) => (
                <CheckRow
                  key={l}
                  label={l}
                  count={count((p) => p.affiliation === l)}
                  checked={filters.labs.includes(l)}
                  onChange={() => setFilters((x) => ({ ...x, labs: toggle(x.labs, l) }))}
                />
              ))}
            </FilterSection>
            <FilterSection title="Public work">
              {WORK_KINDS.map((w) => (
                <CheckRow
                  key={w}
                  label={w}
                  count={count((p) => p.works.some((x) => x.kind === w))}
                  checked={filters.works.includes(w)}
                  onChange={() => setFilters((x) => ({ ...x, works: toggle(x.works, w) }))}
                />
              ))}
            </FilterSection>
          </div>
        </div>
      </aside>

      <div className={shell.members__right}>
        <div className={shell.members__right__content}>
          <button type="button" className={clsx(s.backLink, s.dirBack)} onClick={onBack}>
            <ChevronIcon direction="left" />
            Researcher directory
          </button>
          <div className={clsx(shell.members__right__toolbar, s.dirToolbar)}>
            <div className={s.dirToolbarLeft}>
              <div className={s.dirTitle}>
                <h1 id="all-title" className={s.dirTitleText}>
                  Researchers
                </h1>
                <span className={s.dirTitleCount}>({results.length})</span>
              </div>
              <div className={s.dirSearch}>
                <SearchIcon />
                <input
                  className={s.dirSearchInput}
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, topic or lab"
                  aria-label="Search researchers"
                />
              </div>
            </div>
            <SortDropdown sortByLabel="Sort by:" options={query ? SEARCH_SORT_OPTIONS : SORT_OPTIONS}
              currentSort={sort}
              onSortChange={setSortChoice} />
          </div>

          <div className={shell.members__right__membersList} style={{ flex: 1 }}>
            {results.length === 0 ? (
              <div className={s.dirEmpty}>
                <span className={s.emptyTitle}>No researchers match</span>
                <span className={s.dirEmptyText}>Try a broader topic, or clear a filter.</span>
                <button
                  type="button"
                  className={s.dirClear}
                  onClick={() => {
                    setFilters(EMPTY);
                    setSearch('');
                  }}
                >
                  Clear search and filters
                </button>
              </div>
            ) : (
              <div className={grid.grid}>
                {results.map((r) => (
                  <DirectoryCard
                    key={r.id}
                    r={r}
                    query={query}
                    activeTopics={filters.topics}
                    onTopic={addTopic}
                    onOpen={onOpen}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------- Card: production member grid card + topics and recency (as v1) ---------- */

function DirectoryCard({
  r,
  query,
  activeTopics,
  onTopic,
  onOpen,
}: {
  r: Researcher;
  /** The search, lower-cased; empty when not searching. */
  query: string;
  activeTopics: string[];
  onTopic: (t: string) => void;
  onOpen: (id: string) => void;
}) {
  const fallback = useDefaultAvatar(r.name);
  const hits = (v?: string) => !!query && !!v && v.toLowerCase().includes(query);
  // A topic that matches the search (or a filter) moves to the front, so it is never folded into "+N".
  const ordered = [...r.topics].sort(
    (a, b) => Number(hits(b) || activeTopics.includes(b)) - Number(hits(a) || activeTopics.includes(a)),
  );
  const shown = ordered.slice(0, MAX_CARD_TOPICS);
  const hidden = ordered.length - shown.length;
  // When the hit is only in text the card does not show, an excerpt says why the card is here.
  const visibleHit =
    hits(r.name) || hits(r.affiliation ?? 'Independent') || hits(r.role) || hits(r.location) || shown.some(hits);
  const excerpt = query && !visibleHit ? excerptAround(`${r.current.title}. ${r.current.summary}`, query) : null;
  const works = r.works.length;

  return (
    <div className={clsx(grid.member, s.dirCard)}>
      <div className={clsx(card.root, s.dirCardRoot)}>
        <div className={card.top}>
          <div className={card.avatarWrapper}>
            <div className={card.outerRing}>
              <img alt="" className={card.avatar} src={r.photo ?? fallback} width={72} height={72} loading="lazy" />
            </div>
          </div>
        </div>
        <div className={clsx(card.detailsSection, s.dirDetails)}>
          <div className={card.content}>
            {/* The name is the card's one control; its hit area covers the card (stretched button).
                Topic tags sit above it, so a tag filters instead of opening the profile. */}
            <h3 className={card.primaryText}>
              <button type="button" className={s.dirCardOpen} onClick={() => onOpen(r.id)}>
                <Hit text={r.name} q={query} />
              </button>
            </h3>
            <div className={card.positionDetails}>
              <div className={card.secondaryText}>
                <span className={card.teamName} title={r.affiliation}>
                  <Hit text={r.affiliation ?? 'Independent'} q={query} />
                </span>
              </div>
              <p className={card.secondaryText}>
                <Hit text={r.role} q={query} />
                &nbsp;
              </p>
            </div>
            <div className={card.locationWrapper}>
              {r.location ? (
                <>
                  <LocationIcon />
                  <p className={card.tertiaryText}>
                    <Hit text={r.location} q={query} />
                  </p>
                </>
              ) : (
                '-'
              )}
            </div>
          </div>
          <div className={s.dirResearch}>
            <div className={s.dirTags}>
              {shown.map((t) => (
                <span key={t} title={t} className={s.dirTag}>
                  <Tag
                    value={t}
                    color={
                      activeTopics.includes(t) || hits(t) ? 'var(--background-brand-soft-surface, #f2f5ff)' : undefined
                    }
                    callback={() => onTopic(t)}
                    tagsLength={3}
                    className={hits(t) ? s.tagHit : undefined}
                  />
                </span>
              ))}
              {hidden > 0 && (
                <span title={r.topics.slice(MAX_CARD_TOPICS).join(', ')} className={s.dirTag}>
                  <Tag value={`+${hidden}`} tagsLength={3} />
                </span>
              )}
            </div>
            {excerpt && (
              <p className={s.dirExcerpt}>
                {excerpt.before}
                <mark className={s.hit}>{excerpt.hit}</mark>
                {excerpt.after}
              </p>
            )}
            <p className={s.dirMeta}>
              {formatUpdated(r.updatedAt)}
              {works > 0 && ` · ${works} public ${works === 1 ? 'work' : 'works'}`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The text with every occurrence of the search marked. */
function Hit({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const parts: React.ReactNode[] = [];
  const lower = text.toLowerCase();
  let from = 0;
  let at = lower.indexOf(q);
  while (at !== -1) {
    if (at > from) parts.push(text.slice(from, at));
    parts.push(
      <mark key={at} className={s.hit}>
        {text.slice(at, at + q.length)}
      </mark>,
    );
    from = at + q.length;
    at = lower.indexOf(q, from);
  }
  parts.push(text.slice(from));
  return <>{parts}</>;
}

/** About six words either side of the first hit, cut at word edges, with ellipses where it was cut. */
function excerptAround(text: string, q: string, reach = 40) {
  const at = text.toLowerCase().indexOf(q);
  if (at === -1) return null;
  let start = Math.max(0, at - reach);
  let end = Math.min(text.length, at + q.length + reach);
  if (start > 0) start = text.indexOf(' ', start) + 1 || start;
  if (end < text.length) end = text.lastIndexOf(' ', end) > at + q.length ? text.lastIndexOf(' ', end) : end;
  return {
    before: (start > 0 ? '…' : '') + text.slice(start, at),
    hit: text.slice(at, at + q.length),
    after: text.slice(at + q.length, end) + (end < text.length ? '…' : ''),
  };
}

function CheckRow({
  label,
  count,
  checked,
  onChange,
}: {
  label: string;
  count: number;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className={s.dirFilterRow}>
      <Checkbox checked={checked} onChange={onChange} />
      <span className={s.dirFilterLabel}>{label}</span>
      <span className={s.dirFilterCount}>{count}</span>
    </label>
  );
}

/* Copied from production member-grid-view.tsx */
const LocationIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
    <path
      d="M8 4C7.50555 4 7.0222 4.14662 6.61107 4.42133C6.19995 4.69603 5.87952 5.08648 5.6903 5.54329C5.50108 6.00011 5.45157 6.50277 5.54804 6.98773C5.6445 7.47268 5.8826 7.91814 6.23223 8.26777C6.58186 8.6174 7.02732 8.8555 7.51227 8.95196C7.99723 9.04843 8.49989 8.99892 8.95671 8.8097C9.41352 8.62048 9.80397 8.30005 10.0787 7.88893C10.3534 7.4778 10.5 6.99445 10.5 6.5C10.5 5.83696 10.2366 5.20107 9.76777 4.73223C9.29893 4.26339 8.66304 4 8 4ZM8 8C7.70333 8 7.41332 7.91203 7.16664 7.7472C6.91997 7.58238 6.72771 7.34811 6.61418 7.07403C6.50065 6.79994 6.47094 6.49834 6.52882 6.20736C6.5867 5.91639 6.72956 5.64912 6.93934 5.43934C7.14912 5.22956 7.41639 5.0867 7.70736 5.02882C7.99834 4.97094 8.29994 5.00065 8.57403 5.11418C8.84811 5.22771 9.08238 5.41997 9.2472 5.66664C9.41203 5.91332 9.5 6.20333 9.5 6.5C9.5 6.89782 9.34196 7.27936 9.06066 7.56066C8.77936 7.84196 8.39782 8 8 8ZM8 1C6.54182 1.00165 5.14383 1.58165 4.11274 2.61274C3.08165 3.64383 2.50165 5.04182 2.5 6.5C2.5 8.4625 3.40688 10.5425 5.125 12.5156C5.89701 13.4072 6.76591 14.2101 7.71562 14.9094C7.7997 14.9683 7.89985 14.9999 8.0025 14.9999C8.10515 14.9999 8.20531 14.9683 8.28938 14.9094C9.23734 14.2098 10.1046 13.4069 10.875 12.5156C12.5906 10.5425 13.5 8.4625 13.5 6.5C13.4983 5.04182 12.9184 3.64383 11.8873 2.61274C10.8562 1.58165 9.45818 1.00165 8 1ZM8 13.875C6.96688 13.0625 3.5 10.0781 3.5 6.5C3.5 5.30653 3.97411 4.16193 4.81802 3.31802C5.66193 2.47411 6.80653 2 8 2C9.19347 2 10.3381 2.47411 11.182 3.31802C12.0259 4.16193 12.5 5.30653 12.5 6.5C12.5 10.0769 9.03312 13.0625 8 13.875Z"
      fill="var(--foreground-neutral-secondary, #455468)"
    />
  </svg>
);

export const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden style={{ flexShrink: 0 }}>
    <path
      d="M7.333 12.667A5.333 5.333 0 1 0 7.333 2a5.333 5.333 0 0 0 0 10.667ZM14 14l-2.9-2.9"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
