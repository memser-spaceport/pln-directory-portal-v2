'use client';

import React, { useState } from 'react';
import clsx from 'clsx';
import { Drawer } from '@/components/common/Drawer';
import { Badge } from '@/components/common/Badge';
import { Tabs } from '@/components/common/Tabs';
import { CloseIcon } from '@/components/icons';
import { ExternalIcon } from '@/components/page/spv-spotlight/icons';
import { focusLabel, formatMonth, formatUpdated, type RelationKind, type Researcher } from './mocks';
import { PersonAvatar } from './PersonAvatar';
import { useRequestIntro } from '../intro-shared/useRequestIntro';
import { ContactPress } from './ContactPress';
import { ResearcherEvents, ResearcherForum } from './ResearcherActivity';
import s from './ResearcherRegistry.module.scss';

type Props = {
  researcher: Researcher | null;
  all: Researcher[];
  onClose: () => void;
  onOpen: (id: string) => void;
};

function firstName(name: string) {
  return name.split(' ')[0];
}

/** Says who does what, so the relation never has to be guessed from its position. */
export function relationSentence(owner: string, other: string, kind: RelationKind) {
  const o = firstName(owner);
  const x = firstName(other);
  switch (kind) {
    case 'Advises':
      return `${o} advises ${x}`;
    case 'Advised by':
      return `${x} advises ${o}`;
    case 'Joint grant':
      return `${o} and ${x} share a grant`;
    default:
      return `${o} and ${x} work on the same project`;
  }
}

type Coauthor = { key: string; name: string; id?: string; works: string[] };

export function collectCoauthors(r: Researcher, all: Researcher[]): Coauthor[] {
  const map = new Map<string, Coauthor>();
  for (const w of r.works) {
    const label = `${w.title} (${w.year})`;
    for (const id of w.coauthorIds) {
      const p = all.find((x) => x.id === id);
      if (!p) continue;
      const c = map.get(id) ?? { key: id, name: p.name, id, works: [] };
      c.works.push(label);
      map.set(id, c);
    }
    for (const name of w.otherCoauthors ?? []) {
      const c = map.get(name) ?? { key: name, name, works: [] };
      c.works.push(label);
      map.set(name, c);
    }
  }
  return [...map.values()];
}

const PersonMark = ({ name, photo }: { name: string; photo?: string }) => (
  <PersonAvatar name={name} photo={photo} size="small" />
);

type Tab = 'overview' | 'people' | 'activity';

/**
 * Laid out like the profile panels on Mobbin (Slack, Circle, hilos, Square):
 * a slim title bar with the close, the identity stacked under a larger photo,
 * a label/value facts list, then tabs with counts so the panel is three short
 * reads instead of one long scroll.
 */
export const ResearcherProfileDrawer = ({ researcher: r, all, onClose, onOpen }: Props) => {
  // The intro door every profile has (intro-shared): same modal, same one-request-per-person record.
  const intro = useRequestIntro();
  return (
    <>
      <Drawer isOpen={!!r} onClose={onClose} width={560}>
        {/* Keyed by person: opening a co-author starts on Overview, not on the tab you were on. */}
        {r && <ProfileBody key={r.id} r={r} all={all} onClose={onClose} onOpen={onOpen} intro={intro} />}
      </Drawer>
      {intro.layer}
    </>
  );
};

const ProfileBody = ({
  r,
  all,
  onClose,
  onOpen,
  intro,
}: { r: Researcher; intro: ReturnType<typeof useRequestIntro> } & Omit<Props, 'researcher'>) => {
  const [tab, setTab] = useState<Tab>('overview');
  const coauthors = collectCoauthors(r, all);
  const collaborators = r.collaborators
    .map((c) => ({ ...c, person: all.find((p) => p.id === c.id) }))
    .filter((c): c is typeof c & { person: Researcher } => !!c.person);
  const peopleCount = coauthors.length + collaborators.length;

  const facts: { label: string; value: React.ReactNode }[] = [
    { label: 'Focus area', value: focusLabel(r.focus) },
    ...(r.location ? [{ label: 'Location', value: r.location }] : []),
    ...(r.orcid
      ? [
          {
            label: 'ORCID iD',
            value: (
              <a className={s.factLink} href="#" onClick={(e) => e.preventDefault()}>
                {r.orcid}
                <ExternalIcon />
              </a>
            ),
          },
        ]
      : []),
    // formatUpdated reads "Updated 3 days ago"; the label already says Updated.
    { label: 'Updated', value: formatUpdated(r.updatedAt).replace(/^Updated (\w)/, (_, c: string) => c.toUpperCase()) },
  ];

  return (
    <div className={s.drawer} role="dialog" aria-modal="true" aria-labelledby="researcher-profile-title">
      <div className={s.drawerBar}>
        <span className={s.drawerBarTitle}>Researcher profile</span>
        <button type="button" className={s.closeButton} onClick={onClose} aria-label="Close profile">
          <CloseIcon />
        </button>
      </div>

      <div className={s.drawerBody}>
        <div className={s.drawerHeader}>
          <PersonAvatar name={r.name} photo={r.photo} size="large" className={s.drawerPhoto} />
          <h2 id="researcher-profile-title" className={s.drawerName}>
            {r.name}
            {r.isYou && <Badge variant="brand">You</Badge>}
          </h2>
          <p className={s.drawerRole}>{[r.role, r.affiliation].filter(Boolean).join(' · ')}</p>
          {/* The one contact press (Schedule Meeting with office hours, else Request an intro),
              under the identity where Slack and hilos put a profile's action. */}
          {!r.isYou && (
            <div className={s.drawerIntro}>
              <ContactPress researcher={r} intro={intro} size="s" />
            </div>
          )}
        </div>

        <dl className={s.facts}>
          {facts.map((f) => (
            <div key={f.label} className={s.fact}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>

        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as Tab)}
          tabs={[
            { label: 'Overview', value: 'overview' },
            { label: 'People', value: 'people', badge: peopleCount ? String(peopleCount) : undefined },
            // Events and forum, as on the profile page's Activity tab (2026-12-04: they had sat under Overview).
            { label: 'Activity', value: 'activity' },
          ]}
          classes={{ root: s.drawerTabs }}
        />

        {tab === 'overview' && (
          <section className={s.section} aria-labelledby="sec-current">
            <h3 id="sec-current" className={s.sectionTitle}>
              Current research
            </h3>
            <div className={s.currentCard}>
              <p className={s.currentTitle}>{r.current.title}</p>
              <p className={s.body}>{r.current.summary}</p>
              <p className={s.meta}>Since {formatMonth(r.current.since)}</p>
              <div className={s.badges}>
                {r.topics.map((t) => (
                  <Badge key={t}>{t}</Badge>
                ))}
              </div>
            </div>
          </section>
        )}
        {tab === 'activity' && <ResearcherEvents r={r} all={all} frame="drawer" />}
        {tab === 'activity' && <ResearcherForum key={r.id} r={r} frame="drawer" />}

        {/* Public work is part of Overview, under current research (2026-12-04: it had its own tab). */}
        {tab === 'overview' && (
          <section className={s.section} aria-labelledby="sec-work">
            <h3 id="sec-work" className={s.sectionTitle}>
              Public work{r.works.length > 0 && <span className={s.count}> {r.works.length}</span>}
            </h3>
            {r.works.length === 0 ? (
              <p className={s.empty}>No public work yet.</p>
            ) : (
              <ul className={clsx(s.rows, s.workList)}>
                {r.works.map((w) => {
                  const inDirectory = w.coauthorIds
                    .map((id) => all.find((p) => p.id === id))
                    .filter((p): p is Researcher => !!p);
                  const authors = [
                    ...inDirectory.map((p) => (
                      <button key={p.id} type="button" className={s.inlinePerson} onClick={() => onOpen(p.id)}>
                        {p.name}
                      </button>
                    )),
                    ...(w.otherCoauthors ?? []).map((n) => <span key={n}>{n}</span>),
                  ];
                  return (
                    <li key={w.title} className={s.workRow}>
                      <div className={s.workMain}>
                        {/* Opens the work on its own site, so the title wears the outbound mark at rest. */}
                        <a className={s.workTitle} href="#" onClick={(e) => e.preventDefault()}>
                          {w.title}
                          <span className={s.workOut} aria-hidden>
                            <ExternalIcon />
                          </span>
                        </a>
                        <p className={s.meta}>{[w.kind, w.venue, w.year].filter(Boolean).join(' · ')}</p>
                        {/* Authors under the title, as paper listings read. Names in the directory open their profile. */}
                        {authors.length > 0 && (
                          <p className={s.workAuthors}>
                            With{' '}
                            {authors.map((node, i) => (
                              <React.Fragment key={i}>
                                {node}
                                {i < authors.length - 1 ? ', ' : ''}
                              </React.Fragment>
                            ))}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {tab === 'people' && (
          <>
          <section className={s.section} aria-labelledby="sec-coauthors">
            <h3 id="sec-coauthors" className={s.sectionTitle}>
              Co-authors
            </h3>
            {coauthors.length === 0 ? (
              <p className={s.empty}>No co-authors on public work yet.</p>
            ) : (
              <ul className={s.rows}>
                {coauthors.map((c) => (
                  <li key={c.key} className={s.personRow}>
                    <PersonMark name={c.name} photo={c.id ? all.find((p) => p.id === c.id)?.photo : undefined} />
                    <div className={s.personText}>
                      {c.id ? (
                        <button type="button" className={s.personName} onClick={() => onOpen(c.id!)}>
                          {c.name}
                        </button>
                      ) : (
                        <span className={s.personNameStatic}>
                          {c.name} <span className={s.meta}>· Not in the directory</span>
                        </span>
                      )}
                      {/* The titles are listed under Recent public work, with this name on them. */}
                      <p className={s.meta}>
                        {c.works.length} shared {c.works.length === 1 ? 'work' : 'works'}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={s.section} aria-labelledby="sec-collab">
            <h3 id="sec-collab" className={s.sectionTitle}>
              Research collaborators
            </h3>
            {collaborators.length === 0 ? (
              <p className={s.empty}>No collaborators listed yet.</p>
            ) : (
              <ul className={s.rows}>
                {collaborators.map((c) => (
                  <li key={c.id} className={s.personRow}>
                    <PersonMark name={c.person.name} photo={c.person.photo} />
                    <div className={s.personText}>
                      <button type="button" className={s.personName} onClick={() => onOpen(c.id)}>
                        {c.person.name}
                      </button>
                      <p className={s.relation}>
                        <Badge variant="brand">
                          {c.relation}
                        </Badge>
                        <span>{relationSentence(r.name, c.person.name, c.relation)}</span>
                      </p>
                      <p className={s.meta}>{c.context}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          </>
        )}
      </div>
    </div>
  );
};
