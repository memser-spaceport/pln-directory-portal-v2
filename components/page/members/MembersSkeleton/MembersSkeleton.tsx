'use client';

import { clsx } from 'clsx';
import { useSearchParams } from 'next/navigation';

import { Bone, skeletonSurface, Sweep } from '@/components/common/skeleton';
import { FilterRailSkeleton, RailSection } from '@/components/common/skeleton/FilterRailSkeleton';
import bar from '@/components/common/filters/MobileFilterWrapper/MobileFilterWrapper.module.scss';
import page from '@/app/members/(members-page)/@content/page.module.scss';
import { INITIAL_ITEMS_PER_PAGE, VIEW_TYPE_OPTIONS } from '@/utils/constants';

import list from '../MemberInfiniteList/MemberInfiniteList.module.scss';
import s from './MembersSkeleton.module.scss';

/** Tiles shown below the cards while the next page loads: two and three full rows. */
export const MEMBERS_NEXT_PAGE_TILES = 6;

interface TilesProps {
  view?: string;
  count: number;
  isUserLoggedIn?: boolean;
}

function MemberGridTile({ isUserLoggedIn }: { isUserLoggedIn?: boolean }) {
  return (
    <div className={clsx(s.gridTile, isUserLoggedIn && s.signedIn, skeletonSurface)} data-skeleton-tile="member-grid">
      <div className={s.gridTop}>
        <Bone shape="round" className={s.gridAvatar} />
      </div>
      <div className={s.gridDetails}>
        <div className={clsx(s.line, s.nameLine)}>
          <Bone width="55%" height={16} />
        </div>
        <div className={s.line}>
          <Bone width="65%" height={12} />
        </div>
        <div className={s.line}>
          <Bone width="45%" height={12} />
        </div>
        {isUserLoggedIn && (
          <div className={clsx(s.line, s.locationLine)}>
            <Bone width="40%" height={12} />
          </div>
        )}
      </div>
      <Sweep />
    </div>
  );
}

function MemberListTile() {
  const tags = (
    <div className={clsx(s.row, s.listTags)}>
      <Bone width={66} height={20} shape="pill" />
      <Bone width={75} height={20} shape="pill" />
    </div>
  );
  return (
    <div className={clsx(list.member, list.listMember, s.listTile, skeletonSurface)} data-skeleton-tile="member-list">
      <div className={s.listPhone}>
        <div className={clsx(s.row, s.listName)}>
          <Bone width={32} height={32} shape="round" />
          <Bone width={114} height={16} />
        </div>
        <div className={clsx(s.row, s.line)} style={{ justifyContent: 'flex-start' }}>
          <Bone width={140} height={12} />
          <Bone width={54} height={12} />
        </div>
        {tags}
      </div>
      <div className={s.listWide}>
        <Bone width={72} height={72} shape="round" />
        <div className={s.listLines}>
          <Bone width={114} height={16} />
          <div className={s.row}>
            <Bone width={140} height={12} />
            <Bone width={54} height={12} />
          </div>
        </div>
        {tags}
      </div>
      <Sweep />
    </div>
  );
}

/** Member cards still loading, as children of the cards' own grid or list (the next page uses these too). */
export function MemberTiles({ view, count, isUserLoggedIn }: TilesProps) {
  const isList = view === VIEW_TYPE_OPTIONS.LIST;
  return (
    <>
      {Array.from({ length: count }, (_, index) =>
        isList ? <MemberListTile key={index} /> : <MemberGridTile key={index} isUserLoggedIn={isUserLoggedIn} />,
      )}
    </>
  );
}

/**
 * The results while they load (LAB-3658): a first page of card-shaped tiles in the cards' own grid or list (same
 * columns, gaps, padding and card height), so nothing moves when the cards land. Shown on the first load and on a
 * slow filter change.
 */
export function MembersResultsSkeleton({ view, isUserLoggedIn }: Omit<TilesProps, 'count'>) {
  return (
    <div
      className={view === VIEW_TYPE_OPTIONS.LIST ? list.list : list.grid}
      aria-hidden="true"
      data-skeleton="members-results"
    >
      <MemberTiles view={view} count={INITIAL_ITEMS_PER_PAGE} isUserLoggedIn={isUserLoggedIn} />
    </div>
  );
}

/**
 * The phone and tablet filter bar (Filters, and the sort) while it loads: its real box (MobileFilterWrapper's root,
 * hidden from 1024px), so the cards below it do not move when the bar appears.
 */
export function MembersMobileFilterBarSkeleton() {
  return (
    <div className={bar.root} aria-hidden="true" data-skeleton="mobile-filter-bar">
      <div className={bar.header}>
        <Bone width={74} height={24} shape="pill" sweep />
        <div className={s.toolbarSide}>
          <Bone width={50} height={12} sweep />
          <Bone width={81} height={24} shape="pill" sweep />
        </div>
      </div>
    </div>
  );
}

/** The whole content column while the page loads: the toolbar, the phone title and filter bar, and the results. */
export function MembersPageSkeleton({ isUserLoggedIn }: { isUserLoggedIn?: boolean }) {
  const view = useSearchParams()?.get('viewType') ?? undefined;
  return (
    <div className={page.members__right__content} aria-hidden="true" data-skeleton="members-page">
      <div className={page.members__right__toolbar}>
        <div className={s.titleRow}>
          <Bone width={130} height={28} sweep />
          <Bone width={46} height={12} sweep />
        </div>
        <div className={s.toolbarSide}>
          <Bone width={50} height={12} sweep />
          <Bone width={93} height={36} sweep style={{ borderRadius: 8 }} />
        </div>
      </div>
      <div className={page.members__right__membersList} style={{ flex: 1 }}>
        <div className={list.root}>
          <div className={list.header} style={{ alignItems: 'center' }}>
            <div className={s.titleRow}>
              <Bone width={111} height={24} sweep />
              <Bone width={46} height={12} sweep />
            </div>
          </div>
          <MembersMobileFilterBarSkeleton />
          <MembersResultsSkeleton view={view} isUserLoggedIn={isUserLoggedIn} />
        </div>
      </div>
    </div>
  );
}

// The real rail's sections and their heights (Topics, Roles, Investors).
const RAIL: RailSection[] = [
  {
    height: 343,
    titleWidth: 52,
    blocks: [{ kind: 'label', width: 96 }, { kind: 'input' }, { kind: 'rows', widths: [90, 64, 96, 60, 84, 66] }],
  },
  {
    height: 279,
    titleWidth: 44,
    blocks: [{ kind: 'label', width: 84 }, { kind: 'input' }, { kind: 'rows', widths: [60, 36, 36, 40] }],
  },
  {
    height: 503,
    titleWidth: 76,
    blocks: [
      { kind: 'toggle', width: 120 },
      { kind: 'rows', widths: [110, 92] },
    ],
  },
];

/** The filter rail while the page loads. */
export function MembersFiltersSkeleton() {
  return <FilterRailSkeleton sections={RAIL} />;
}
