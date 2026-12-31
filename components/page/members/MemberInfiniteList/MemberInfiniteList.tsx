'use client';

import { clsx } from 'clsx';
import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import InfiniteScroll from 'react-infinite-scroll-component';

import { PAGE_ROUTES, VIEW_TYPE_OPTIONS } from '@/utils/constants';
import { isFirstScreenCard } from '@/utils/first-screen-cards';
import { IMember } from '@/types/members.types';
import { getAnalyticsMemberInfo, getAnalyticsUserInfo } from '@/utils/common.utils';
import { useMemberAnalytics } from '@/analytics/members.analytics';
import { useInfiniteMembersList } from '@/services/members/hooks/useInfiniteMembersList';
import { useIsClient } from '@/hooks/useIsClient';
import { MembersMobileFilters } from '@/components/page/members/MembersFilter/MembersMobileFilters';
import EmptyResult from '@/components/core/empty-result';
import { MembersInvitePrompt } from '@/components/page/members/MembersInvitePrompt';
import { MembersListResults } from '@/components/page/members/MembersContentLoader';

import MemberGridView from '../member-grid-view';
import MemberListView from '../member-list-view';
import { useActiveMemberFilters } from '../hooks/useActiveMemberFilters';
import { MembersAppliedFilters } from '../MembersAppliedFilters';
import { getActiveMemberFilters } from '../utils/getActiveMemberFilters';
import { MembersSearch } from '../MembersSearch';
import { MembersQuickFilters } from '../MembersQuickFilters';

import {
  MEMBERS_NEXT_PAGE_TILES,
  MemberTiles,
  MembersMobileFilterBarSkeleton,
  MembersResultsSkeleton,
} from '../MembersSkeleton';
import s from './MemberInfiniteList.module.scss';

// One empty list for every render: a fresh `[]` would look like a new list to the first-cards state below and loop.
const EMPTY: IMember[] = [];

const MemberInfiniteList = (props: any) => {
  const members = props?.members ?? EMPTY;
  const userInfo = props?.userInfo;
  const searchParams = props?.searchParams;
  const totalItems = props?.totalItems;
  const isUserLoggedIn = props?.isUserLoggedIn;
  const analytics = useMemberAnalytics();
  const isClient = useIsClient();
  const viewType = searchParams['viewType'] || VIEW_TYPE_OPTIONS.GRID;
  // The total is the at-rest count only once the URL has caught up with a return to All (700 ms debounce).
  const isListAtRest = getActiveMemberFilters(new URLSearchParams(searchParams)).length === 0;

  const { clear: clearFilters } = useActiveMemberFilters();
  // Where the focus goes when the last filter chip leaves the page with it.
  const resultsRef = useRef<HTMLDivElement>(null);
  const focusResults = useCallback(() => resultsRef.current?.focus({ preventScroll: true }), []);

  const onMemberOnClickHandler = (e: any, member: IMember) => {
    analytics.onMemberCardClicked(getAnalyticsUserInfo(userInfo), getAnalyticsMemberInfo(member), viewType);
  };

  const { data, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteMembersList(
    {
      searchParams,
    },
    {
      initialData: { items: members, total: totalItems },
    },
  );

  // Cards past the ones this list first showed came from scrolling: they fade in. The first cards never do.
  const [shownAtFirst, setShownAtFirst] = useState({ members, count: data.length });
  if (shownAtFirst.members !== members) {
    setShownAtFirst({ members, count: data.length });
  }
  const firstAppendedIndex = shownAtFirst.members === members ? shownAtFirst.count : data.length;

  return (
    <div className={s.root}>
      <div className={s.header}>
        {/* Not a heading: the toolbar's "Members" is the page's one h1 at every width (LAB-3089). */}
        <p className={s.title} aria-hidden="true">
          Members
        </p>
        <div className={s.count}>({totalItems})</div>
      </div>
      <MembersSearch className={s.mobileSearch} />
      {/* The bar is browser-only (LAB-2888); its skeleton holds its place in the server HTML, so the cards do not move
          down when it appears (LAB-3658). Chosen here, not in the bar: importing the skeleton there reordered the
          app's shared CSS chunks. */}
      {isClient ? (
        <MembersMobileFilters userInfo={userInfo} isUserLoggedIn={isUserLoggedIn} searchParams={searchParams} />
      ) : (
        <MembersMobileFilterBarSkeleton />
      )}
      <MembersQuickFilters
        totalMembers={isListAtRest ? totalItems : undefined}
        isListAtRest={isListAtRest}
        listSearchParams={searchParams}
      />
      <MembersAppliedFilters totalMembers={totalItems} listSearchParams={searchParams} onEmptied={focusResults} />
      {/* The page's one skeleton (LAB-3658): on a slow filter change, and below the cards while the next page loads. */}
      <div ref={resultsRef} tabIndex={-1} role="group" aria-label="Members list" className={s.results}>
        <MembersListResults skeleton={<MembersResultsSkeleton view={viewType} isUserLoggedIn={isUserLoggedIn} />}>
          {members?.length === 0 && <EmptyResult onClearAll={clearFilters} />}
          <MembersInvitePrompt
            searchBy={searchParams?.search || searchParams?.searchBy}
            isUserLoggedIn={!!isUserLoggedIn}
            resultsCount={members?.length ?? 0}
          />
          <InfiniteScroll
            scrollableTarget="body"
            loader={null}
            hasMore={hasNextPage}
            dataLength={data.length}
            next={fetchNextPage}
            style={{ overflow: 'unset' }}
          >
            <div
              className={clsx({
                [s.grid]: VIEW_TYPE_OPTIONS.GRID === viewType,
                [s.list]: VIEW_TYPE_OPTIONS.LIST === viewType,
              })}
            >
              {data?.map((member, index) => (
                <Link
                  prefetch={false}
                  href={`${PAGE_ROUTES.MEMBERS}/${member?.id}`}
                  key={member.id}
                  className={clsx(s.member, {
                    [s.listMember]: VIEW_TYPE_OPTIONS.LIST === viewType,
                    [s.appended]: index >= firstAppendedIndex,
                  })}
                  onClick={(e) => onMemberOnClickHandler(e, member)}
                >
                  {VIEW_TYPE_OPTIONS.GRID === viewType && (
                    <MemberGridView
                      isUserLoggedIn={isUserLoggedIn}
                      member={member}
                      isFirstScreen={isFirstScreenCard(index)}
                    />
                  )}
                  {VIEW_TYPE_OPTIONS.LIST === viewType && (
                    <MemberListView
                      isUserLoggedIn={isUserLoggedIn}
                      member={member}
                      isFirstScreen={isFirstScreenCard(index)}
                    />
                  )}
                </Link>
              ))}
              {isFetchingNextPage && (
                <MemberTiles view={viewType} count={MEMBERS_NEXT_PAGE_TILES} isUserLoggedIn={isUserLoggedIn} />
              )}
            </div>
          </InfiniteScroll>
        </MembersListResults>
      </div>
    </div>
  );
};

export default MemberInfiniteList;
