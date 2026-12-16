import { clsx } from 'clsx';

import { Bone, skeletonSurface, Sweep } from '@/components/common/skeleton';
import { FilterRailSkeleton, RailSection } from '@/components/common/skeleton/FilterRailSkeleton';
import bar from '@/components/common/filters/MobileFilterWrapper/MobileFilterWrapper.module.scss';
import page from '@/app/teams/(teams-page)/@content/page.module.css';
import { ITEMS_PER_PAGE } from '@/utils/constants';

import list from '../TeamList/TeamList.module.scss';
import s from './TeamsSkeleton.module.scss';

/** Tiles shown below the cards while the next page loads: two and three full rows. */
export const TEAMS_NEXT_PAGE_TILES = 6;

function TeamTile() {
  return (
    <div className={clsx(s.tile, skeletonSurface)} data-skeleton-tile="team">
      <div className={s.top}>
        <Bone className={s.logo} />
      </div>
      <div className={s.details}>
        <div className={clsx(s.line, s.name)}>
          <Bone width="50%" height={14} />
        </div>
        <div className={s.line}>
          <Bone width="90%" height={10} />
        </div>
        <div className={s.line}>
          <Bone width="80%" height={10} />
        </div>
        <div className={s.line}>
          <Bone width="60%" height={10} />
        </div>
        <div className={s.tags}>
          <Bone width={72} height={20} shape="pill" />
          <Bone width={56} height={20} shape="pill" />
        </div>
      </div>
      <Sweep />
    </div>
  );
}

/** Team cards still loading, as children of the cards' own grid (the next page uses these too). */
export function TeamTiles({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <TeamTile key={index} />
      ))}
    </>
  );
}

/**
 * The results while they load (LAB-3658): a first page of card-shaped tiles in the cards' own grid, so nothing moves
 * when the cards land. Shown on the first load and on a slow filter change.
 */
export function TeamsResultsSkeleton() {
  return (
    <div className={list.grid} aria-hidden="true" data-skeleton="teams-results" data-testid="teams-grid-skeleton">
      <TeamTiles count={ITEMS_PER_PAGE} />
    </div>
  );
}

/** The whole content column while the page loads: the toolbar, the phone title and filter bar, and the results. */
export function TeamsPageSkeleton() {
  return (
    <div className={page.team__right__content} aria-hidden="true" data-skeleton="teams-page">
      <div className={page.team__right__toolbar}>
        <div className={s.titleRow}>
          <Bone width={92} height={28} sweep />
          <Bone width={42} height={12} sweep />
        </div>
        <div className={s.toolbarSide}>
          <Bone width={50} height={12} sweep />
          <Bone width={93} height={36} sweep style={{ borderRadius: 8 }} />
        </div>
      </div>
      <div className={page.team__right__teamslist}>
        <div className={list.root}>
          <div className={list.titleSec} style={{ alignItems: 'center' }}>
            <div className={s.titleRow}>
              <Bone width={78} height={24} sweep />
              <Bone width={42} height={12} sweep />
            </div>
          </div>
          <div className={bar.root}>
            <div className={bar.header}>
              <Bone width={74} height={24} shape="pill" sweep />
              <div className={s.toolbarSide}>
                <Bone width={50} height={12} sweep />
                <Bone width={81} height={24} shape="pill" sweep />
              </div>
            </div>
          </div>
          <TeamsResultsSkeleton />
        </div>
      </div>
    </div>
  );
}

// The real rail's sections and their heights (Community Affiliations, Focus Area, Tags, and two more).
const RAIL: RailSection[] = [
  {
    height: 363,
    titleWidth: 160,
    blocks: [
      { kind: 'label', width: 180, lines: 2 },
      { kind: 'input' },
      { kind: 'rows', widths: [76, 40, 112, 52, 50, 66] },
    ],
  },
  { height: 347, titleWidth: 84, blocks: [{ kind: 'rows', widths: [130, 110, 92, 80, 120, 86], tree: true }] },
  {
    height: 311,
    titleWidth: 36,
    blocks: [{ kind: 'label', width: 150 }, { kind: 'input' }, { kind: 'rows', widths: [70, 90, 60, 80] }],
  },
  {
    height: 275,
    titleWidth: 96,
    blocks: [{ kind: 'label', width: 150 }, { kind: 'input' }, { kind: 'rows', widths: [80, 60, 90] }],
  },
  { height: 419, titleWidth: 80, blocks: [{ kind: 'toggle', width: 120 }] },
];

/** The filter rail while the page loads. */
export function TeamsFiltersSkeleton() {
  return <FilterRailSkeleton sections={RAIL} />;
}
