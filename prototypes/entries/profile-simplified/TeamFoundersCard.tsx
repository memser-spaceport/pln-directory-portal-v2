'use client';

import type { IMember } from '@/types/members.types';

import { DetailsSection, DetailsSectionHeader } from '@/components/common/profile/DetailsSection';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';

import s from './TabbedTeam.module.scss';

/**
 * The founders, apart from everyone else on it (standup 2026-12-28, after
 * Y Combinator's "Active founders"). It sits under Details, so it stays in view
 * on every tab. The Members card then lists the rest, so no one is on the page twice.
 */
export function TeamFoundersCard({ teamId, founders }: { teamId: string; founders: IMember[] }) {
  if (founders.length === 0) return null;
  return (
    <DetailsSection>
      <DetailsSectionHeader title="Founders" />
      <ul className={s.founders}>
        {founders.map((m) => (
          <li key={m.id}>
            <a className={s.founder} href={`/members/${m.id}`} target="_blank" rel="noreferrer">
              <img
                className={s.founderPhoto}
                src={m.profile || getDefaultAvatar(m.name)}
                alt=""
                width={48}
                height={48}
              />
              <span className={s.founderText}>
                <span className={s.founderName}>{m.name}</span>
                <span className={s.founderRole}>{m.teams.find((t) => t.id === teamId)?.role}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </DetailsSection>
  );
}
