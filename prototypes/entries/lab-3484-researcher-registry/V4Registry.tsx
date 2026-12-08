'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { SpvTopBar } from '@/components/page/spv-spotlight/SpvTopBar/SpvTopBar';
import V4AgentMode from './V4AgentMode';
import { Evidence, Profile } from './V4Profile';
import { fields, funding, money, people, type Field, type Person } from './v4Mocks';
import s from './V4Registry.module.scss';

const variants = ['A', 'B', 'C'] as const;
type Variant = (typeof variants)[number];
const labels = { A: 'Field map', B: 'Directory plus', C: 'Agent mode' };
const tabs = ['Map', 'People', 'Teams', 'Money', 'News'] as const;
type Tab = (typeof tabs)[number];
const getVariant = (): Variant => {
  const value = new URLSearchParams(location.search).get('variant');
  return value === 'B' || value === 'C' ? value : 'A';
};
const scrollTop = () => {
  document.body.scrollTop = 0;
  window.scrollTo(0, 0);
};

export default function V4Registry() {
  const [variant, setVariant] = useState<Variant>('A');
  const [field, setField] = useState<Field | null>(null);
  const [tab, setTab] = useState<Tab>('Map');
  const [person, setPerson] = useState<Person | null>(null);
  const [member, setMember] = useState(false);
  const [claimed, setClaimed] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const reset = () => {
      setVariant(getVariant());
      setField(null);
      setPerson(null);
      setNotice('');
      scrollTop();
    };
    const change = (next: Variant) => {
      const url = new URL(location.href);
      url.searchParams.set('variant', next);
      history.pushState(null, '', url);
      reset();
    };
    const keys = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
      if (
        e.target instanceof Element &&
        e.target.closest('input, textarea, select, [contenteditable], [role="tablist"]')
      )
        return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      change(variants[(variants.indexOf(getVariant()) + (e.key === 'ArrowLeft' ? 2 : 1)) % 3]);
    };
    const frame = requestAnimationFrame(() => {
      setVariant(getVariant());
      setReady(true);
    });
    addEventListener('keydown', keys);
    addEventListener('popstate', reset);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('keydown', keys);
      removeEventListener('popstate', reset);
    };
  }, []);

  const open = (next: Person) => {
    setPerson(next);
    scrollTop();
  };
  const showField = (next: Field) => {
    setTab('Map');
    setField(next);
    scrollTop();
  };
  const visible = people.filter((p) => !removed.includes(p.id));
  const nearby = visible.filter((p) => p.field === field?.id);
  return (
    <div className={s.root}>
      <SpvTopBar
        label="R&D network"
        account={null}
        onBrandClick={() => {
          setField(null);
          setPerson(null);
          scrollTop();
        }}
      />
      <main className={s.main}>
        <aside className={s.reviewIntro}>
          Researcher Directory v4 prototype · Fictional data only · Nothing is saved
        </aside>
        <p className={s.question}>Which option would you share? What would make you claim a profile?</p>
        {ready &&
          (variant === 'C' ? (
            <V4AgentMode />
          ) : person ? (
            <Profile
              key={person.id}
              person={person}
              member={member}
              claimed={claimed.includes(person.id)}
              directoryOnly={variant === 'B'}
              onBack={() => {
                setPerson(null);
                scrollTop();
              }}
              onClaim={() => setClaimed((old) => [...old, person.id])}
              onRemove={() => {
                setRemoved((old) => [...old, person.id]);
                setPerson(null);
                setNotice('Tracked profile hidden in this preview. Nothing was saved.');
                scrollTop();
              }}
            />
          ) : variant === 'B' ? (
            <Directory people={visible} member={member} claimed={claimed} onOpen={open} />
          ) : field ? (
            <FieldMap
              field={field}
              tab={tab}
              onTab={setTab}
              people={nearby}
              member={member}
              claimed={claimed}
              onOpen={open}
              onBack={() => {
                setField(null);
                scrollTop();
              }}
            />
          ) : (
            <FieldOverview onField={showField} />
          ))}
        {notice && <p role="status">{notice}</p>}
        <details id="fixture-sources" className={s.sourceNote}>
          <summary>Sources used · Fictional records</summary>
          <p>Source links point here in this draft. No facts refer to real people or awards.</p>
          <p>
            OpenAlex, ORCID and Scholar illustrate public sources. Grant records, news sources and curator notes are
            mock records.
          </p>
        </details>
      </main>
      <nav className={s.reviewBar} aria-label="Prototype review controls">
        <label>
          Preview as{' '}
          <select value={member ? 'member' : 'guest'} onChange={(e) => setMember(e.target.value === 'member')}>
            <option value="guest">Signed out</option>
            <option value="member">Approved member</option>
          </select>
        </label>
        <div className={s.variantLinks}>
          <a aria-label="Previous variant" href={`?variant=${variants[(variants.indexOf(variant) + 2) % 3]}`}>
            ←
          </a>
          {variants.map((v) => (
            <a key={v} href={`?variant=${v}`} aria-current={variant === v ? 'page' : undefined} aria-label={labels[v]}>
              {v}
            </a>
          ))}
          <a aria-label="Next variant" href={`?variant=${variants[(variants.indexOf(variant) + 1) % 3]}`}>
            →
          </a>
        </div>
        <span aria-live="polite">
          {variant}: {labels[variant]}
        </span>
      </nav>
    </div>
  );
}

function FieldOverview({ onField }: { onField: (field: Field) => void }) {
  const [drafts, setDrafts] = useState([
    { name: 'Research infrastructure', why: 'Help labs share tools and records.' },
  ]);
  const [propose, setPropose] = useState(false);
  const [name, setName] = useState('');
  const [why, setWhy] = useState('');
  return (
    <>
      <header className={s.hero}>
        <p className={s.eyebrow}>Explore the R&D network</p>
        <h1>See who shapes each field</h1>
        <p>Find the labs, people and funders behind the work.</p>
        <a className={s.textButton} href="#field-list">
          Explore fields ↓
        </a>
      </header>
      <section id="field-list" className={s.section}>
        <div className={s.sectionHead}>
          <h2>Fields</h2>
          <Button style="border" onClick={() => setPropose(!propose)}>
            Propose a field
          </Button>
        </div>
        {propose && (
          <form
            className={s.panel}
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim() || !why.trim()) return;
              setDrafts([...drafts, { name: name.trim(), why: why.trim() }]);
              setName('');
              setWhy('');
              setPropose(false);
            }}
          >
            <h3>Propose a draft field</h3>
            <label className={s.label}>
              Name
              <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={70} />
            </label>
            <label className={s.label}>
              Why this field?
              <textarea required value={why} onChange={(e) => setWhy(e.target.value)} maxLength={300} />
            </label>
            <Button type="submit">Add mock draft</Button>
          </form>
        )}
        <div className={s.fieldGrid}>
          {fields.map((f) => {
            const events = funding.filter((e) => e.field === f.id);
            const count = people.filter((p) => p.field === f.id).length;
            return (
              <article className={s.panel} key={f.id}>
                <p className={s.eyebrow}>
                  {f.id} <Evidence source="Field catalog" />
                </p>
                <h3>{f.name}</h3>
                <p>{f.definition}</p>
                <p>
                  {f.topics.length} sub-fields · {count} {count === 1 ? 'researcher' : 'researchers'} ·{' '}
                  {new Set(events.map((e) => e.team)).size} teams
                </p>
                <p>
                  {money(events.filter((e) => e.instrument === 'Grant').reduce((n, e) => n + e.amount, 0))} in grants ·
                  Last 5 years <Evidence source="Grant records" />
                </p>
                <Button onClick={() => onField(f)}>
                  See the map<span className={s.srOnly}> for {f.name}</span>
                </Button>
              </article>
            );
          })}
          {drafts.map((draft, i) => (
            <article className={s.panel} key={i}>
              <Badge>Draft</Badge>
              <h3>{draft.name}</h3>
              <p>{draft.why}</p>
              <p>{i === 0 ? 'Proposed by a mock member' : 'Proposed by you in this preview'}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

type PeopleProps = { people: Person[]; member: boolean; claimed: string[]; onOpen: (p: Person) => void };
function PeopleList({ people, member, claimed, onOpen }: PeopleProps) {
  const roles = ['Researcher', 'Lab lead'];
  return people.length ? (
    <div className={s.groups}>
      {roles.map((role) => {
        const group = people
          .filter((p) => p.role === role)
          .sort((a, b) => (member ? Number(b.featured) - Number(a.featured) : 0));
        return (
          group.length > 0 && (
            <section key={role} aria-label={role}>
              {member && <h3>{role === 'Researcher' ? 'Researchers' : 'Lab leads'}</h3>}
              {group.map((p) => (
                <article key={p.id} className={s.person}>
                  <span className={s.avatar} aria-hidden="true">
                    {p.name
                      .split(' ')
                      .map((word) => word[0])
                      .join('')}
                  </span>
                  <div>
                    <button className={s.personLink} type="button" onClick={() => onOpen(p)}>
                      {p.name}
                    </button>{' '}
                    <Evidence source={p.source} />
                    <p>
                      {p.affiliation} · {p.topic} <Evidence source={p.source} />
                    </p>
                    {p.tracked && !claimed.includes(p.id) ? (
                      <Badge>Unclaimed · from public sources</Badge>
                    ) : (
                      <Badge>Claimed</Badge>
                    )}
                    {p.featured && member && <Badge>Featured</Badge>}
                  </div>
                </article>
              ))}
            </section>
          )
        );
      })}
    </div>
  ) : (
    <p>No researchers match.</p>
  );
}

function Directory(props: PeopleProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [join, setJoin] = useState(false);
  const [imported, setImported] = useState('');
  const results = props.people.filter(
    (p) =>
      (!filter || p.field === filter) &&
      `${p.name} ${p.affiliation} ${p.topic}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <header className={s.directoryHeader}>
        <p className={s.eyebrow}>Researcher Directory</p>
        <h1>Find researchers and their work</h1>
        <p>Search by name, affiliation or topic.</p>
        <Button style="border" onClick={() => setJoin(!join)}>
          Add your research
        </Button>
      </header>
      {join && (
        <section className={s.panel}>
          <h2>Import from ORCID or OpenAlex</h2>
          <p>Use a fictional record to preview your public work.</p>
          <div className={s.actions}>
            <Button onClick={() => setImported('ORCID')}>Import from ORCID</Button>
            <Button style="border" onClick={() => setImported('OpenAlex')}>
              Import from OpenAlex
            </Button>
          </div>
          {imported && <p role="status">Mock work from {imported} is ready to review. Nothing was saved.</p>}
        </section>
      )}
      <div className={s.directory}>
        <aside className={s.filters}>
          <label className={s.label}>
            Filter by field
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All fields</option>
              {fields.map((f) => (
                <option value={f.id} key={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <small>From public sources · Fictional preview</small>
        </aside>
        <section>
          <label className={s.label}>
            Search researchers
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <h2>
            {results.length} {results.length === 1 ? 'researcher' : 'researchers'}
          </h2>
          <PeopleList {...props} people={results} />
          {!results.length && (
            <Button
              style="border"
              onClick={() => {
                setQuery('');
                setFilter('');
              }}
            >
              Clear filters
            </Button>
          )}
        </section>
      </div>
    </>
  );
}

function FieldMap({
  field,
  tab,
  onTab,
  onBack,
  ...props
}: PeopleProps & {
  field: Field;
  tab: Tab;
  onTab: (tab: Tab) => void;
  onBack: () => void;
}) {
  const [node, setNode] = useState<{ title: string; detail: string; source: string } | null>(null);
  const events = funding.filter((e) => e.field === field.id);
  const columns = [
    {
      title: 'Sub-fields',
      values: field.topics.map((topic) => ({
        title: topic,
        detail: 'Example bottleneck: standard measures for work in this sub-field.',
        source: 'Field catalog',
      })),
    },
    {
      title: 'Teams and labs',
      values: events.map((e) => ({
        title: e.team,
        detail: `Works on ${e.topic}. Receives support from ${e.funder}.`,
        source: 'Funding record',
      })),
    },
    {
      title: 'Funders',
      values: events.map((e) => ({
        title: e.funder,
        detail: `${e.instrument}: ${money(e.amount)} to ${e.team} in ${e.year}.`,
        source: 'Funding record',
      })),
    },
  ];
  return (
    <>
      <button className={s.textButton} type="button" onClick={onBack}>
        ‹ All fields
      </button>
      <header className={s.directoryHeader}>
        <p className={s.eyebrow}>{field.id} · Field map</p>
        <h1>{field.name}</h1>
        <p>
          {field.definition} <Evidence source="Field catalog" />
        </p>
        {field.id !== 'FA4' && <Badge>Detail coming</Badge>}
      </header>
      <nav className={s.tabs} aria-label="Field views">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            onClick={() => {
              setNode(null);
              onTab(t);
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      <section className={s.section} aria-label={tab}>
        {tab === 'Map' && (
          <>
            <h2>From research to support</h2>
            <p>Select a node to see its connections.</p>
            <div className={s.pipeline}>
              {columns.map((col) => (
                <section key={col.title} className={s.panel}>
                  <h3>{col.title}</h3>
                  {col.values.map((item) => (
                    <div key={item.title} className={s.node}>
                      <button
                        type="button"
                        className={s.textButton}
                        aria-pressed={node?.title === item.title}
                        onClick={() => setNode(item)}
                      >
                        {item.title} →
                      </button>
                      <Evidence source={item.source} />
                    </div>
                  ))}
                </section>
              ))}
            </div>
            {node && (
              <aside className={s.panel} aria-live="polite">
                <h3>{node.title}</h3>
                <p>
                  {node.detail} <Evidence source={node.source} />
                </p>
              </aside>
            )}
          </>
        )}
        {tab === 'People' && (
          <>
            <h2>People in {field.name}</h2>
            <PeopleList {...props} />
          </>
        )}
        {tab === 'Teams' && (
          <>
            <h2>Teams and labs</h2>
            <div className={s.fieldGrid}>
              {events.map((e) => (
                <article key={e.id} className={s.panel}>
                  <h3>{e.team}</h3>
                  <p>
                    {e.topic} · {e.funder} <Evidence source="Funding record" />
                  </p>
                </article>
              ))}
            </div>
          </>
        )}
        {tab === 'Money' && (
          <>
            <h2>Funding events</h2>
            <div className={s.totals}>
              {['type', 'year'].map((key) => (
                <section className={s.panel} key={key}>
                  <h3>Total by {key === 'type' ? 'funder type' : 'year'}</h3>
                  {[...new Set(events.map((e) => (key === 'type' ? e.type : e.year)))].map((value) => (
                    <p key={value}>
                      {value}:{' '}
                      {money(
                        events
                          .filter((e) => (key === 'type' ? e.type : e.year) === value)
                          .reduce((sum, e) => sum + e.amount, 0),
                      )}{' '}
                      <Evidence source="Funding records" />
                    </p>
                  ))}
                </section>
              ))}
            </div>
            <ul className={s.eventList}>
              {events.map((e) => (
                <li key={e.id}>
                  <b>
                    {e.funder} → {e.team}
                  </b>
                  <span>
                    {e.instrument} · {e.year} · {money(e.amount)} <Evidence source="Funding record" />
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        {tab === 'News' && (
          <>
            <h2>Field news</h2>
            {events.map((e) => (
              <p key={e.id}>
                {e.team} receives a {e.instrument.toLowerCase()} from {e.funder}. <Evidence source="News record" />
              </p>
            ))}
          </>
        )}
        <p className={s.sourceNote}>From public sources · Fictional preview · Updated December 2026</p>
      </section>
    </>
  );
}
