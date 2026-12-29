'use client';

import { CSSProperties } from 'react';
import { clsx } from 'clsx';
import { useSearchParams } from 'next/navigation';

import { Bone, skeletonSurface, Sweep } from '@/components/common/skeleton';
import { FilterRailSkeleton } from '@/components/common/skeleton/FilterRailSkeleton';
import page from '@/app/projects/(projects-page)/@content/page.module.css';
import { INITIAL_ITEMS_PER_PAGE, VIEW_TYPE_OPTIONS } from '@/utils/constants';

import filter from '../project-filter.module.scss';
import { MembersMobileFilterBarSkeleton } from '../../members/MembersSkeleton/MembersMobileFilterBarSkeleton';
import list from '../ProjectsList.module.scss';
import s from './ProjectsSkeleton.module.scss';

/** Tiles shown below the cards while the next page loads: two and three full rows. */
export const PROJECTS_NEXT_PAGE_TILES = 6;

function ProjectGridTile() {
  return (
    <div className={clsx(s.gridTile, skeletonSurface)} data-skeleton-tile="project-grid">
      <div className={s.gridTop}>
        <Bone className={s.logo} />
      </div>
      <div className={s.gridDetails}>
        <div className={clsx(s.line, s.name)}>
          <Bone width="45%" height={14} />
        </div>
        <div className={s.line}>
          <Bone width="90%" height={10} />
        </div>
        <div className={s.line}>
          <Bone width="80%" height={10} />
        </div>
        <div className={s.line}>
          <Bone width="55%" height={10} />
        </div>
        <div className={clsx(s.line, s.maintainer)}>
          <Bone width={64} height={10} />
          <Bone width={20} height={20} />
          <Bone width={110} height={10} />
        </div>
        <div className={s.tags}>
          <Bone width="38%" height={26} shape="pill" />
          <Bone width="38%" height={26} shape="pill" />
        </div>
      </div>
      <Sweep />
    </div>
  );
}

function ProjectListTile() {
  const tags = (
    <div className={s.row}>
      <Bone width={100} height={24} shape="pill" />
      <Bone width={100} height={24} shape="pill" />
    </div>
  );
  // In a list row's box (its 16px inset below 1024px), as each real row is.
  return (
    <div className={list.listItem}>
      <div className={clsx(s.listTile, skeletonSurface)} data-skeleton-tile="project-list">
        <Bone width={72} height={72} />
        <div className={s.listText}>
          <Bone width={120} height={18} style={{ marginTop: 5 }} />
          <Bone width="85%" height={12} style={{ marginTop: 6 }} />
          <Bone width="60%" height={12} />
          <div className={s.listTagsPhone}>{tags}</div>
        </div>
        <div className={s.listSide}>
          {tags}
          <div className={s.row}>
            <Bone width={66} height={12} />
            <Bone width={20} height={20} />
            <Bone width={120} height={12} />
          </div>
        </div>
        <Sweep />
      </div>
    </div>
  );
}

/** Project cards still loading, as children of the cards' own grid or list (the next page uses these too). */
export function ProjectTiles({ view, count }: { view?: string; count: number }) {
  const Tile = view === VIEW_TYPE_OPTIONS.LIST ? ProjectListTile : ProjectGridTile;
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <Tile key={index} />
      ))}
    </>
  );
}

/**
 * The results while they load (LAB-3658): a first page of card-shaped tiles in the cards' own grid or list, so
 * nothing moves when the cards land. Shown on the first load and on a slow filter change.
 */
export function ProjectsResultsSkeleton({ view }: { view?: string }) {
  const isList = view === VIEW_TYPE_OPTIONS.LIST;
  return (
    <div
      className={isList ? list.list : list.grid}
      aria-hidden="true"
      data-skeleton="projects-results"
      data-testid={isList ? 'projects-list-skeleton' : 'projects-grid-skeleton'}
    >
      <ProjectTiles view={view} count={INITIAL_ITEMS_PER_PAGE} />
    </div>
  );
}

const control: CSSProperties = { borderRadius: 8 };

/** The whole content column while the page loads: the toolbar, the phone title and filter bar, and the results. */
export function ProjectsPageSkeleton() {
  const view = useSearchParams()?.get('viewType') ?? undefined;
  const sortAndView = (
    <div className={s.side}>
      <Bone width={50} height={12} sweep />
      <Bone width={93} height={36} sweep style={control} />
      <Bone width={80} height={36} sweep style={control} />
    </div>
  );
  return (
    <div className={page.project__cn} aria-hidden="true" data-skeleton="projects-page">
      <div className={page.project__cn__toolbar}>
        <div className={s.toolbarWide}>
          <div className={s.titleRow}>
            <Bone width={112} height={28} sweep />
            <Bone width={34} height={12} sweep />
          </div>
          {sortAndView}
        </div>
      </div>
      <div style={{ width: '100%' }}>
        <div className={list.titlesec} style={{ alignItems: 'center' }}>
          <div className={s.titleRow}>
            <Bone width={104} height={24} sweep />
            <Bone width={34} height={12} sweep />
          </div>
          <div className={list.view}>
            <Bone width={80} height={40} sweep style={control} />
          </div>
        </div>
        <MembersMobileFilterBarSkeleton />
        <ProjectsResultsSkeleton view={view} />
      </div>
    </div>
  );
}

// Where the real flat rail's controls are, from the top of its body: the search, New Projects, Inactive projects
// only, the focus areas, Projects Raising Funds, Maintained By, and the tags.
const at = (top: number, left: number, width: number | string, height: number, extra?: CSSProperties) => ({
  position: 'absolute' as const,
  top,
  left,
  width,
  height,
  ...extra,
});
const RAIL: { style: CSSProperties; shape?: 'round' | 'pill' }[] = [
  { style: at(6, 0, 140, 14) },
  { style: at(60, 0, 88, 12) },
  { style: at(58, 195, 28, 16), shape: 'pill' },
  { style: at(100, 0, 142, 12) },
  { style: at(98, 195, 28, 16), shape: 'pill' },
  ...[148, 197, 246, 290, 339, 388].flatMap((top, index) => [
    { style: at(top, 0, 16, 16) },
    { style: at(top + 2, 24, [120, 110, 92, 80, 116, 84][index], 12) },
    { style: at(top, 202, 28, 16), shape: 'pill' as const },
  ]),
  { style: at(432, 0, 231, 1) },
  { style: at(455, 0, 24, 24), shape: 'round' },
  { style: at(459, 28, 150, 12) },
  { style: at(453, 195, 28, 16), shape: 'pill' },
  { style: at(497, 0, 231, 1) },
  { style: at(522, 0, 96, 12) },
  { style: at(550, 0, 231, 42, { borderRadius: 8 }) },
  { style: at(616, 0, 40, 12) },
  ...[
    [648, 0, 34],
    [648, 42, 86],
    [648, 136, 42],
    [684, 0, 166],
    [720, 0, 136],
    [720, 144, 62],
    [756, 0, 99],
    [756, 107, 74],
  ].map(([top, left, width]) => ({ style: at(top, left, width, 28), shape: 'pill' as const })),
];

/** The filter rail while the page loads: the panel's header, then each control of the flat rail in its place. */
export function ProjectsFiltersSkeleton() {
  return (
    <FilterRailSkeleton bodyClassName={filter.body}>
      <div className={s.rail}>
        {RAIL.map((bone, index) => (
          <Bone key={index} style={bone.style} shape={bone.shape} />
        ))}
      </div>
    </FilterRailSkeleton>
  );
}
