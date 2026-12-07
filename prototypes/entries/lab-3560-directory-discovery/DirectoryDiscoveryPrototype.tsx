'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import { Tabs } from '@/components/common/Tabs/Tabs';
import memberCard from '@/components/page/members/MemberCard/MemberCard.module.scss';
import teamCard from '@/components/page/teams/TeamList/components/TeamGridView/TeamGridView.module.scss';
import { collections, people, teams, tierLabels, tiers, type Collection, type Tier } from './mocks';
import s from './DirectoryDiscovery.module.scss';

type Page = 'Members' | 'Teams';
type Mode = 'Impact order' | 'Collections';
type Result = { id: string; name: string; detail: string; sub?: string; tier: Tier; collections: Collection[] };

const subscribeToMount = () => () => {};
const getClientMount = () => true;
const getServerMount = () => false;

const memberResults: Result[] = people.map((person) => {
  const team = teams.find((item) => item.id === person.teamId)!;
  return { ...person, detail: person.role, sub: team.name, tier: team.tier };
});

function ResultCard({ result, page }: { result: Result; page: Page }) {
  const initials = result.name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('');

  return page === 'Members' ? (
    <article className={`${memberCard.root} ${s.memberCard}`}>
      <div className={memberCard.top}>
        <div className={memberCard.avatarWrapper}>
          <span className={`${memberCard.avatar} ${s.initials}`} aria-hidden="true">
            {initials}
          </span>
        </div>
      </div>
      <div className={`${memberCard.detailsSection} ${s.memberDetails}`}>
        <p className={`${memberCard.primaryText} ${s.wrap}`}>{result.name}</p>
        <p className={`${memberCard.secondaryText} ${s.wrap}`}>{result.detail}</p>
        <p className={`${memberCard.tertiaryText} ${s.wrap}`}>{result.sub}</p>
      </div>
    </article>
  ) : (
    <article className={`${teamCard.grid} ${s.teamCard}`}>
      <div className={teamCard.profileContainer}>
        <span className={`${teamCard.profileImage} ${s.initials}`} aria-hidden="true">
          {initials}
        </span>
      </div>
      <div className={teamCard.detailsContainer}>
        <p className={`${teamCard.teamName} ${s.wrap}`}>{result.name}</p>
        <p className={`${teamCard.teamDesc} ${s.wrap}`}>{result.detail}</p>
      </div>
    </article>
  );
}

export default function DirectoryDiscoveryPrototype() {
  const mounted = useSyncExternalStore(subscribeToMount, getClientMount, getServerMount);
  const [page, setPage] = useState<Page>('Members');
  const [mode, setMode] = useState<Mode>('Impact order');
  const [collection, setCollection] = useState<Collection | null>(null);
  const [query, setQuery] = useState('');
  const queryInput = useRef<HTMLInputElement>(null);

  if (!mounted) return <div className={s.mountGate} />;

  const term = query.trim().toLowerCase();
  const results = (page === 'Members' ? memberResults : teams).filter((row: Result) =>
    `${row.name} ${row.detail} ${row.sub ?? ''}`.toLowerCase().includes(term),
  );
  const visible = results
    .filter((row) => mode !== 'Collections' || !collection || row.collections.includes(collection))
    .sort((a, b) => a.name.localeCompare(b.name));
  const groups =
    mode === 'Impact order'
      ? tiers.map((tier) => ({ title: tierLabels[tier], rows: visible.filter((row) => row.tier === tier) }))
      : [{ title: null, rows: visible }];
  const clear = () => {
    setCollection(null);
    setQuery('');
    queryInput.current?.focus();
  };

  return (
    <div className={s.root}>
      <div className={s.review}>
        <div className={s.reviewContent}>
          <p>
            Design comparison <span>·</span> Fictional data
          </p>
          <div className={s.mode} role="group" aria-label="Design option">
            {(['Impact order', 'Collections'] as const).map((option) => (
              <button key={option} type="button" aria-pressed={mode === option} onClick={() => setMode(option)}>
                {option}
              </button>
            ))}
          </div>
        </div>
      </div>
      <main className={s.content}>
        <header className={s.heading}>
          <h1>Directory</h1>
          <Tabs
            value={page}
            onValueChange={(value) => {
              if (value === 'Members' || value === 'Teams') setPage(value);
            }}
            tabs={[
              { label: 'Members', value: 'Members' },
              { label: 'Teams', value: 'Teams' },
            ]}
          />
        </header>
        <section className={s.panel} aria-labelledby="directory-title">
          <div className={s.toolbar}>
            <div className={s.titleRow}>
              <h2 id="directory-title">{page}</h2>
              <span role="status">
                {visible.length} {visible.length === 1 ? (page === 'Members' ? 'member' : 'team') : page.toLowerCase()}
              </span>
            </div>
            <div className={s.search}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                <circle cx="11" cy="11" r="6" />
                <path d="m16 16 4 4" />
              </svg>
              <input
                ref={queryInput}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label={`Search ${page.toLowerCase()}`}
                placeholder={`Search ${page.toLowerCase()}`}
              />
            </div>
          </div>
          {mode === 'Collections' && (
            <div className={s.collections} role="group" aria-label="Collections">
              {[null, ...collections].map((item) => (
                <button
                  key={item ?? 'all'}
                  type="button"
                  aria-pressed={collection === item}
                  onClick={() => setCollection(item)}
                >
                  {item ?? 'All'}
                </button>
              ))}
            </div>
          )}
          {mode === 'Impact order' && (
            <p className={s.explain}>
              {page === 'Members' ? 'Members follow the order of their main team. ' : ''}
              This view is for people with access to team priorities.
            </p>
          )}
          {visible.length === 0 ? (
            <div className={s.empty}>
              <h3>No {page.toLowerCase()} match</h3>
              <button type="button" onClick={clear}>
                Clear search and filters
              </button>
            </div>
          ) : (
            groups
              .filter(({ rows }) => rows.length > 0)
              .map(({ title, rows }) => (
                <div className={s.group} key={title ?? 'all'}>
                  {title && (
                    <div className={s.groupHeading}>
                      <h3>{title}</h3>
                      <span>{rows.length}</span>
                    </div>
                  )}
                  <ul className={s.grid} aria-label={title ?? collection ?? page}>
                    {rows.map((row) => (
                      <li key={row.id}>
                        <ResultCard result={row} page={page} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))
          )}
        </section>
      </main>
    </div>
  );
}
