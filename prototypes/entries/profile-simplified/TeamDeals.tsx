'use client';

import { Badge } from '@/components/common/Badge';
import { DetailsSection, DetailsSectionHeader } from '@/components/common/profile/DetailsSection';

import s from './TabbedTeam.module.scss';

/** Offers this team gives the network (production's Deals). Mock data. */
export const TEAM_DEALS = [
  {
    id: 'deal-storage',
    title: '5 TiB of free storage for 12 months',
    description: 'For teams storing public datasets. Includes setup help from the engineering team.',
    category: 'Storage',
  },
  {
    id: 'deal-review',
    title: 'Free protocol design review',
    description: 'One session with the research team before you launch a network.',
    category: 'Research',
  },
];

/** The Deals tab. The page draws no tab for a team with no active deals (standup 2026-12-28). */
export function TeamDeals() {
  return (
    <DetailsSection>
      <DetailsSectionHeader title={`Deals (${TEAM_DEALS.length})`} />
      <ul className={s.deals}>
        {TEAM_DEALS.map((d) => (
          <li key={d.id}>
            <a className={s.deal} href="/deals" target="_blank" rel="noreferrer">
              <span className={s.dealHead}>
                <span className={s.dealTitle}>{d.title}</span>
                <Badge>{d.category}</Badge>
              </span>
              <span className={s.dealText}>{d.description}</span>
            </a>
          </li>
        ))}
      </ul>
    </DetailsSection>
  );
}
