'use client';

import React from 'react';
import { Drawer } from '@/components/common/Drawer';
import { Badge } from '@/components/common/Badge';
import { CloseIcon } from '@/components/icons';
import { focusLabel, formatMonth, formatUpdated, initials, type RelationKind, type Researcher } from './mocks';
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
function relationSentence(owner: string, other: string, kind: RelationKind) {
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

function collectCoauthors(r: Researcher, all: Researcher[]): Coauthor[] {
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

const PersonMark = ({ name }: { name: string }) => (
  <span className={s.avatarSmall} aria-hidden>
    {initials(name)}
  </span>
);

export const ResearcherProfileDrawer = ({ researcher: r, all, onClose, onOpen }: Props) => {
  const coauthors = r ? collectCoauthors(r, all) : [];
  const collaborators = r
    ? r.collaborators
        .map((c) => ({ ...c, person: all.find((p) => p.id === c.id) }))
        .filter((c): c is typeof c & { person: Researcher } => !!c.person)
    : [];

  return (
    <Drawer isOpen={!!r} onClose={onClose} width={640}>
      {r && (
        <div className={s.drawer} role="dialog" aria-modal="true" aria-labelledby="researcher-profile-title">
          <div className={s.drawerHeader}>
            <span className={s.avatarLarge} aria-hidden>
              {initials(r.name)}
            </span>
            <div className={s.drawerIdentity}>
              <h2 id="researcher-profile-title" className={s.drawerName}>
                {r.name}
                {r.isYou && <Badge variant="brand">You</Badge>}
              </h2>
              <p className={s.drawerRole}>{[r.role, r.affiliation].filter(Boolean).join(' · ')}</p>
              <p className={s.drawerMeta}>
                {[r.location, formatUpdated(r.updatedAt)].filter(Boolean).join(' · ')}
                {r.orcid && (
                  <>
                    {' · '}
                    <a className={s.inlineLink} href="#" onClick={(e) => e.preventDefault()}>
                      ORCID {r.orcid}
                    </a>
                  </>
                )}
              </p>
            </div>
            <button type="button" className={s.closeButton} onClick={onClose} aria-label="Close profile">
              <CloseIcon />
            </button>
          </div>

          <section className={s.section} aria-labelledby="sec-current">
            <h3 id="sec-current" className={s.sectionTitle}>
              Current research
            </h3>
            <div className={s.currentCard}>
              <p className={s.currentTitle}>{r.current.title}</p>
              <p className={s.body}>{r.current.summary}</p>
              <p className={s.meta}>
                {focusLabel(r.focus)} · Since {formatMonth(r.current.since)}
              </p>
              <div className={s.badges}>
                {r.topics.map((t) => (
                  <Badge key={t}>{t}</Badge>
                ))}
              </div>
            </div>
          </section>

          <section className={s.section} aria-labelledby="sec-work">
            <h3 id="sec-work" className={s.sectionTitle}>
              Recent public work
            </h3>
            {r.works.length === 0 ? (
              <p className={s.empty}>No public work yet.</p>
            ) : (
              <ul className={s.rows}>
                {r.works.map((w) => (
                  <li key={w.title} className={s.workRow}>
                    <div className={s.workMain}>
                      <a className={s.workTitle} href="#" onClick={(e) => e.preventDefault()}>
                        {w.title}
                      </a>
                      <p className={s.meta}>{[w.kind, w.venue, w.year].filter(Boolean).join(' · ')}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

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
                    <PersonMark name={c.name} />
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
                      <p className={s.meta}>Co-author of {c.works.join('; ')}</p>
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
                    <PersonMark name={c.person.name} />
                    <div className={s.personText}>
                      <button type="button" className={s.personName} onClick={() => onOpen(c.id)}>
                        {c.person.name}
                      </button>
                      <p className={s.relation}>
                        <Badge variant="brand" noBorder>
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
        </div>
      )}
    </Drawer>
  );
};
