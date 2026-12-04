'use client';

/*
 * Researcher directory — LAB-3484 (evidence in LAB-3482).
 *
 * A peer comes here with a task and needs a shortlist. Cards lead with what someone is
 * working on NOW (research line + topics), then methods, then one reason to get in touch.
 * Default sort is "Recently updated" because recency mattered in the collaborator-search study.
 * No impact metric (citations, h-index) — the studies found no agreement on one.
 *
 * Reuse map:
 * - Page shell        → @/app/members/(members-page)/@content/page.module.scss
 * - Filter rail       → FilterSection + Checkbox (@/components/common/...)
 * - Sort              → SortDropdown (@/components/common/filters/SortDropdown)
 * - Topic/method tags → Tag (@/components/ui/Tag)
 * - Grid + card       → MemberInfiniteList.module.scss + MemberCard.module.scss (production member
 *                       grid card), extended with the research line, topics and recency below
 * - Avatar            → useDefaultAvatar (production fallback avatar)
 */

import { useMemo, useState } from 'react';
import clsx from 'clsx';
import Link from 'next/link';

import { FilterSection } from '@/components/common/filters/FilterSection';
import { SortDropdown } from '@/components/common/filters/SortDropdown';
import { Checkbox } from '@/components/common/Checkbox';
import { Tag } from '@/components/ui/Tag';

import { useDefaultAvatar } from '@/hooks/useDefaultAvatar';

import { PrototypeNavBar } from '../nav-shared/PrototypeNavBar';
import { PrototypeMobileNav } from '../nav-shared/PrototypeMobileNav';

import shell from '@/app/members/(members-page)/@content/page.module.scss';
import grid from '@/components/page/members/MemberInfiniteList/MemberInfiniteList.module.scss';
import card from '@/components/page/members/MemberCard/MemberCard.module.scss';

import {
  RESEARCHERS,
  formatUpdated,
  hasIntent,
  profileHref,
  type Researcher,
  type WorkType,
} from '../researcher-shared/mocks';
import s from './ResearcherDirectoryPrototype.module.scss';

const SORT_OPTIONS = [
  { value: 'recent', label: 'Recently updated' },
  { value: 'name', label: 'Name (A–Z)' },
];

type IntentKey = 'openProblem' | 'offers' | 'seeks';
const INTENTS: { key: IntentKey; label: string }[] = [
  { key: 'openProblem', label: 'Has an open problem' },
  { key: 'offers', label: 'Offers expertise' },
  { key: 'seeks', label: 'Looking for help' },
];

const WORK_TYPES: WorkType[] = ['Paper', 'Preprint', 'Technical note', 'Code', 'Dataset'];

const uniqueSorted = (lists: string[][]) => Array.from(new Set(lists.flat())).sort((a, b) => a.localeCompare(b));
const TOPICS = uniqueSorted(RESEARCHERS.map((r) => r.topics));
const METHODS = uniqueSorted(RESEARCHERS.map((r) => r.methods));

type Filters = {
  topics: string[];
  methods: string[];
  intents: IntentKey[];
  workTypes: WorkType[];
};
const EMPTY: Filters = { topics: [], methods: [], intents: [], workTypes: [] };

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

export default function ResearcherDirectoryPrototype() {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('recent');
  const [filters, setFilters] = useState<Filters>(EMPTY);

  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matches = RESEARCHERS.filter((r) => {
      if (q) {
        const haystack = [r.name, r.team, r.researchLine, ...r.topics, ...r.methods].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      // Within a group: any match. Across groups: all must match.
      if (filters.topics.length && !filters.topics.some((t) => r.topics.includes(t))) return false;
      if (filters.methods.length && !filters.methods.some((m) => r.methods.includes(m))) return false;
      if (filters.intents.length && !filters.intents.some((k) => Boolean(r[k]))) return false;
      if (filters.workTypes.length && !r.works.some((w) => filters.workTypes.includes(w.type))) return false;
      return true;
    });
    return matches.sort((a, b) =>
      sort === 'name' ? a.name.localeCompare(b.name) : b.updatedAt.localeCompare(a.updatedAt),
    );
  }, [search, sort, filters]);

  const activeCount =
    filters.topics.length + filters.methods.length + filters.intents.length + filters.workTypes.length;

  const addTopic = (topic: string) =>
    setFilters((f) => (f.topics.includes(topic) ? f : { ...f, topics: [...f.topics, topic] }));

  return (
    <>
      {/* Shared prototype header + bottom bar. Its 80px sticky height is what the
          members shell's sticky filter rail (top: --app-header-height) expects. */}
      <PrototypeNavBar hasUnreadNews={false} newsHref="/prototypes/homepage?state=signed-in" />
      <PrototypeMobileNav hasUnreadNews={false} newsHref="/prototypes/homepage?state=signed-in" />
      <div className={shell.members}>
        <aside className={clsx(shell.members__left, shell.members__left__filterweb)}>
          <div className={s.filters}>
            <div className={s.filtersHeader}>
              <span className={s.filtersTitle}>Filters</span>
              {activeCount > 0 && (
                <button type="button" className={s.clearAll} onClick={() => setFilters(EMPTY)}>
                  Clear all ({activeCount})
                </button>
              )}
            </div>
            <div className={s.filtersBody}>
              <FilterSection title="Topics">
                {TOPICS.map((t) => (
                  <CheckRow
                    key={t}
                    label={t}
                    checked={filters.topics.includes(t)}
                    onChange={() => setFilters((f) => ({ ...f, topics: toggle(f.topics, t) }))}
                  />
                ))}
              </FilterSection>
              <FilterSection title="Methods & tools">
                {METHODS.map((m) => (
                  <CheckRow
                    key={m}
                    label={m}
                    checked={filters.methods.includes(m)}
                    onChange={() => setFilters((f) => ({ ...f, methods: toggle(f.methods, m) }))}
                  />
                ))}
              </FilterSection>
              <FilterSection title="Open to contact about">
                {INTENTS.map((i) => (
                  <CheckRow
                    key={i.key}
                    label={i.label}
                    checked={filters.intents.includes(i.key)}
                    onChange={() => setFilters((f) => ({ ...f, intents: toggle(f.intents, i.key) }))}
                  />
                ))}
              </FilterSection>
              <FilterSection title="Public work">
                {WORK_TYPES.map((w) => (
                  <CheckRow
                    key={w}
                    label={w}
                    checked={filters.workTypes.includes(w)}
                    onChange={() => setFilters((f) => ({ ...f, workTypes: toggle(f.workTypes, w) }))}
                  />
                ))}
              </FilterSection>
            </div>
          </div>
        </aside>

        <div className={shell.members__right}>
          <div className={shell.members__right__content}>
            <div className={shell.members__right__toolbar}>
              <div className={s.toolbarInner}>
                <div className={s.toolbarLeft}>
                  <div className={s.title}>
                    <h1 className={s.titleText}>Researchers</h1>
                    <span className={s.titleCount}>({results.length})</span>
                  </div>
                  <div className={s.search}>
                    <SearchIcon />
                    <input
                      className={s.searchInput}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search research questions, topics, methods or names"
                      aria-label="Search researchers"
                    />
                  </div>
                </div>
                <SortDropdown sortByLabel="Sort by:" options={SORT_OPTIONS} currentSort={sort} onSortChange={setSort} />
              </div>
            </div>

            <p className={s.intro}>
              Explore our researcher database: see what people across the network are working on now, check their
              papers, code and datasets, and find someone to collaborate with.
            </p>

            <div className={shell.members__right__membersList} style={{ flex: 1 }}>
              {results.length === 0 ? (
                <div className={s.empty}>
                  <span className={s.emptyTitle}>No researchers match</span>
                  <span className={s.emptyText}>Try a broader topic, or clear a filter.</span>
                  {activeCount > 0 && (
                    <button type="button" className={s.clearAll} onClick={() => setFilters(EMPTY)}>
                      Clear all filters
                    </button>
                  )}
                </div>
              ) : (
                <div className={grid.grid}>
                  {results.map((r) => (
                    <ResearcherCard key={r.id} r={r} activeTopics={filters.topics} onTopic={addTopic} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------- Card ---------- */

function ResearcherCard({
  r,
  activeTopics,
  onTopic,
}: {
  r: Researcher;
  activeTopics: string[];
  onTopic: (topic: string) => void;
}) {
  // Production default avatar (dicebear shapes seeded by name), same as a member with no photo.
  const avatar = useDefaultAvatar(r.name);
  const workCount = r.works.length;
  const shownTopics = r.topics.slice(0, MAX_CARD_TOPICS);
  const hiddenTopics = r.topics.length - shownTopics.length;

  return (
    <Link href={profileHref(r.id)} className={clsx(grid.member, s.cardLink)}>
      {/* Production member card (MemberCard.module.scss): gradient top, ringed avatar,
          centred name / team / role / location. Research details sit under the location. */}
      <div className={clsx(card.root, s.cardRoot)}>
        <div className={card.top}>
          <div className={card.avatarWrapper}>
            <div className={card.outerRing}>
              <img alt="" className={card.avatar} src={avatar} width={72} height={72} />
            </div>
          </div>
        </div>
        <div className={clsx(card.detailsSection, s.details)}>
          {/* Same slot and style as production's "Available to connect" badge. */}
          {hasIntent(r) && <div className={card.availableToConnectBadge}>Open to collaborate</div>}
          <div className={card.content}>
            <h3 className={card.primaryText}>{r.name}</h3>
            <div className={card.positionDetails}>
              <div className={card.secondaryText}>
                <span className={card.teamName} title={r.team}>
                  {r.team}
                </span>
              </div>
              <p className={card.secondaryText}>{r.role}&nbsp;</p>
            </div>
            <div className={card.locationWrapper}>
              {r.location ? (
                <>
                  <LocationIcon />
                  <p className={card.tertiaryText}>{r.location}</p>
                </>
              ) : (
                '-'
              )}
            </div>
          </div>

          {/* The research question lives on the profile only; the card keeps topics + recency. */}
          <div className={s.research}>
            <div className={s.tagRow}>
              {shownTopics.map((t) => (
                <span
                  key={t}
                  title={t}
                  className={s.tagHit}
                  // The card is a link; a topic click filters instead of opening the profile.
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                >
                  {/* Production member skill tag (list view): grey, one line, ellipsis.
                      A topic that is an active filter takes the brand tint. */}
                  <Tag
                    value={t}
                    color={activeTopics.includes(t) ? 'var(--background-brand-soft-surface, #f2f5ff)' : undefined}
                    callback={() => onTopic(t)}
                    tagsLength={3}
                  />
                </span>
              ))}
              {hiddenTopics > 0 && (
                <span title={r.topics.slice(MAX_CARD_TOPICS).join(', ')}>
                  <Tag value={`+${hiddenTopics}`} tagsLength={3} />
                </span>
              )}
            </div>
            <p className={s.meta}>
              {formatUpdated(r.updatedAt)}
              {workCount > 0 && ` · ${workCount} public ${workCount === 1 ? 'work' : 'works'}`}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}

const MAX_CARD_TOPICS = 2;

/* Copied from production member-grid-view.tsx */
const LocationIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
    <path
      d="M8 4C7.50555 4 7.0222 4.14662 6.61107 4.42133C6.19995 4.69603 5.87952 5.08648 5.6903 5.54329C5.50108 6.00011 5.45157 6.50277 5.54804 6.98773C5.6445 7.47268 5.8826 7.91814 6.23223 8.26777C6.58186 8.6174 7.02732 8.8555 7.51227 8.95196C7.99723 9.04843 8.49989 8.99892 8.95671 8.8097C9.41352 8.62048 9.80397 8.30005 10.0787 7.88893C10.3534 7.4778 10.5 6.99445 10.5 6.5C10.5 5.83696 10.2366 5.20107 9.76777 4.73223C9.29893 4.26339 8.66304 4 8 4ZM8 8C7.70333 8 7.41332 7.91203 7.16664 7.7472C6.91997 7.58238 6.72771 7.34811 6.61418 7.07403C6.50065 6.79994 6.47094 6.49834 6.52882 6.20736C6.5867 5.91639 6.72956 5.64912 6.93934 5.43934C7.14912 5.22956 7.41639 5.0867 7.70736 5.02882C7.99834 4.97094 8.29994 5.00065 8.57403 5.11418C8.84811 5.22771 9.08238 5.41997 9.2472 5.66664C9.41203 5.91332 9.5 6.20333 9.5 6.5C9.5 6.89782 9.34196 7.27936 9.06066 7.56066C8.77936 7.84196 8.39782 8 8 8ZM8 1C6.54182 1.00165 5.14383 1.58165 4.11274 2.61274C3.08165 3.64383 2.50165 5.04182 2.5 6.5C2.5 8.4625 3.40688 10.5425 5.125 12.5156C5.89701 13.4072 6.76591 14.2101 7.71562 14.9094C7.7997 14.9683 7.89985 14.9999 8.0025 14.9999C8.10515 14.9999 8.20531 14.9683 8.28938 14.9094C9.23734 14.2098 10.1046 13.4069 10.875 12.5156C12.5906 10.5425 13.5 8.4625 13.5 6.5C13.4983 5.04182 12.9184 3.64383 11.8873 2.61274C10.8562 1.58165 9.45818 1.00165 8 1ZM8 13.875C6.96688 13.0625 3.5 10.0781 3.5 6.5C3.5 5.30653 3.97411 4.16193 4.81802 3.31802C5.66193 2.47411 6.80653 2 8 2C9.19347 2 10.3381 2.47411 11.182 3.31802C12.0259 4.16193 12.5 5.30653 12.5 6.5C12.5 10.0769 9.03312 13.0625 8 13.875Z"
      fill="var(--foreground-neutral-secondary, #455468)"
    />
  </svg>
);

function CheckRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className={s.filterRow}>
      <Checkbox checked={checked} onChange={onChange} />
      <span className={s.filterRowLabel}>{label}</span>
    </label>
  );
}

const SearchIcon = () => (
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
