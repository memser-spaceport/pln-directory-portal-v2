'use client';

import { clsx } from 'clsx';
import { useSearchParams } from 'next/navigation';
import { ReactNode } from 'react';

import { Bone, skeletonSurface, Sweep } from '@/components/common/skeleton';
import { FilterRailSkeleton, RailSection } from '@/components/common/skeleton/FilterRailSkeleton';
import DashboardPagesLayout from '@/components/core/dashboard-pages-layout/DashboardPagesLayout';
import { BackButton } from '@/components/ui/BackButton';
import { MembersMobileFilterBarSkeleton } from '@/components/page/members/MembersSkeleton/MembersMobileFilterBarSkeleton';
import { readContributorsTab } from '@/services/events/contributors';
import { EVENTS_LIST_PATH } from '@/utils/constants';

import ep from '@/components/page/events/all-events/AllEventsPage.module.scss';
import mine from '@/components/page/events/my-submissions/MySubmissionsPage.module.scss';

import card from './ContributorCard.module.scss';
import { CONTRIBUTORS_LEDE, CONTRIBUTORS_TITLE } from './contributors-copy';
import page from './ContributorsPage.module.scss';
import s from './ContributorsSkeleton.module.scss';

/** Enough tiles to fill the first screen at any width. */
const TILES = 12;

// The real rail's sections and their heights: the search, Contributed as (3 options), Region (4 on the dev data).
const RAIL: RailSection[] = [
  { height: 64, blocks: [{ kind: 'input' }] },
  { height: 179, titleWidth: 104, blocks: [{ kind: 'rows', widths: [48, 64, 62] }] },
  { height: 211, titleWidth: 52, blocks: [{ kind: 'rows', widths: [56, 98, 84, 92] }] },
];

/** One line of the card's text: a bone in the line's own height. */
function Line({ height, className, children }: { height: number; className?: string; children: ReactNode }) {
  return (
    <span className={clsx(s.line, className)} style={{ height }}>
      {children}
    </span>
  );
}

/**
 * A contributor card while it loads, in the card's own classes (ContributorCard): a person's photo, name, "Role · Team"
 * and city; a team's logo and name; how they contributed; the event count and last event. A person's tile is as tall
 * as a row of people cards (184px), a team's as a row of team cards (152px).
 */
function ContributorTile({ person }: { person: boolean }) {
  return (
    <div className={clsx(card.card, s.tile, skeletonSurface)} data-skeleton-tile="contributor">
      <span className={card.top}>
        <Bone
          width={48}
          height={48}
          shape={person ? 'round' : undefined}
          style={person ? undefined : { borderRadius: 8 }}
        />
        <span className={card.who}>
          <Line height={24}>
            <Bone width={person ? 120 : 104} height={16} />
          </Line>
          {person && (
            <Line height={20}>
              <Bone width={136} height={12} />
            </Line>
          )}
        </span>
      </span>
      {person && (
        <Line height={20}>
          <Bone width={14} height={14} shape="round" />
          <Bone width={88} height={12} />
        </Line>
      )}
      <Line height={16} className={card.roles}>
        <Bone width={96} height={10} />
      </Line>
      <span className={card.foot}>
        <Line height={17}>
          <Bone width={52} height={12} />
        </Line>
        <Line height={17}>
          <Bone width={96} height={12} />
        </Line>
      </span>
      <Sweep />
    </div>
  );
}

/**
 * The Event contributors page while the list loads (LAB-3668): the page's own frame (DashboardPagesLayout, the
 * filter rail on the left from 1024px, the content column centred), its Back link, heading and lede as they are,
 * then the People | Teams switch, the phone filter bar, the result line and the cards as bones in their own boxes,
 * so nothing moves when the page lands. The tiles follow the address's tab.
 */
export function ContributorsPageSkeleton() {
  const person = readContributorsTab(useSearchParams()?.get('tab')) === 'people';
  return (
    <div className={page.shell} data-skeleton="contributors-page">
      <DashboardPagesLayout
        filters={
          <div className={ep.railWrap}>
            <FilterRailSkeleton sections={RAIL} />
          </div>
        }
        content={
          <div className={page.content} aria-busy="true">
            <BackButton to={EVENTS_LIST_PATH} forceTo className={mine.back} />
            <header className={page.header}>
              <h1 className={mine.title}>{CONTRIBUTORS_TITLE}</h1>
              <p className={page.lede}>{CONTRIBUTORS_LEDE}</p>
            </header>
            {/* People | Teams with their counts: the switch's own box, from 1024px. */}
            <div className={clsx(ep.viewSwitch, page.tabs)} aria-hidden="true" data-skeleton="contributors-switch">
              <Bone width={102} height={24} className={s.option} sweep />
              <Bone width={91} height={24} className={s.option} sweep />
            </div>
            <div className={page.mobileFilters}>
              <MembersMobileFilterBarSkeleton labelWidth={40} menuWidth={79} />
            </div>
            <p className={clsx(page.resultLine, s.resultLine)} aria-hidden="true">
              <Bone width={80} height={12} sweep />
            </p>
            <ul className={page.grid} aria-hidden="true" data-skeleton="contributors-results">
              {Array.from({ length: TILES }, (_, index) => (
                <li key={index}>
                  <ContributorTile person={person} />
                </li>
              ))}
            </ul>
          </div>
        }
      />
    </div>
  );
}
