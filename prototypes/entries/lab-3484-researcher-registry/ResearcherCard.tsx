'use client';

import React from 'react';
import clsx from 'clsx';
import { Badge } from '@/components/common/Badge';
import { formatUpdated, type Researcher } from './mocks';
import { PersonAvatar } from './PersonAvatar';
import s from './ResearcherRegistry.module.scss';

type Props = {
  researcher: Researcher;
  /** Without it the card is a static picture of itself (the walkthrough's preview). */
  onOpen?: (id: string) => void;
  /** Shown in place of the current-research line while it is still empty. */
  linePlaceholder?: string;
};

/**
 * The directory's researcher card. One component for the list and for the
 * walkthrough's preview, so what someone previews is what the list draws.
 */
export const ResearcherCard = ({ researcher: r, onOpen, linePlaceholder }: Props) => {
  const body = (
    <>
      <PersonAvatar name={r.name} photo={r.photo} />
      <span className={s.cardBody}>
        <span className={s.cardName}>
          {r.name}
          {r.isYou && <Badge variant="brand">You</Badge>}
        </span>
        <span className={s.cardRole}>{[r.role, r.affiliation].filter(Boolean).join(' · ')}</span>
        {r.current.title ? (
          <span className={s.cardLine}>{r.current.title}</span>
        ) : (
          <span className={clsx(s.cardLine, s.cardLinePending)}>{linePlaceholder}</span>
        )}
        {r.topics.length > 0 && (
          <span className={s.badges}>
            {r.topics.map((t) => (
              <Badge key={t}>{t}</Badge>
            ))}
          </span>
        )}
        <span className={s.meta}>
          {formatUpdated(r.updatedAt)}
          {r.works.length > 0 && ` · ${r.works.length} public ${r.works.length === 1 ? 'work' : 'works'}`}
        </span>
      </span>
    </>
  );

  if (!onOpen) return <div className={clsx(s.card, s.cardStatic)}>{body}</div>;
  return (
    <button type="button" className={s.card} onClick={() => onOpen(r.id)}>
      {body}
    </button>
  );
};
