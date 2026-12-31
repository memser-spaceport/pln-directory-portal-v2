'use client';

import Link from 'next/link';
import { ReactNode, useCallback, useRef } from 'react';
import { ITeam, ITeamFilterSelectedItems, ITeamsSearchParams } from '@/types/teams.types';
import { IUserInfo } from '@/types/shared.types';
import { PAGE_ROUTES, VIEW_TYPE_OPTIONS } from '@/utils/constants';
import { isFirstScreenCard } from '@/utils/first-screen-cards';
import { getAnalyticsTeamInfo, getAnalyticsUserInfo, triggerLoader } from '@/utils/common.utils';
import { useTeamAnalytics } from '@/analytics/teams.analytics';
import InfiniteScroll from 'react-infinite-scroll-component';

import { TeamAddCard } from './components/TeamAddCard';
import { TeamGridView } from './components/TeamGridView';
import { TeamsMobileFilters } from './components/TeamsMobileFilters';
import { TeamsScopeTabs } from '@/components/page/teams/TeamsScopeTabs';
import { TeamsSearch } from '../TeamsSearch';
import { TeamsAppliedFilters } from '../TeamsAppliedFilters';
import { TeamsQuickFilters } from '../TeamsQuickFilters';
import { FilterResults } from '@/components/common/filters/FilterResultsLoader';

import { TEAMS_NEXT_PAGE_TILES, TeamTiles, TeamsResultsSkeleton } from '../TeamsSkeleton';

import s from './TeamList.module.scss';

interface TeamListProps {
  teams: ITeam[];
  totalTeams: number;
  followingTotal?: number;
  hasNextPage: boolean;
  fetchNextPage: () => void;
  isFetchingNextPage: boolean;
  searchParams: ITeamsSearchParams;
  userInfo?: IUserInfo;
  filterValues?: ITeamFilterSelectedItems;
  isLoggedIn?: boolean;
  /**
   * Open a team's news over the grid, from its "N new posts" chip. Owned by
   * TeamsContent so the modal outlives this list, and stable (useCallback) so
   * threading it down doesn't defeat TeamGridView's memo.
   */
  onOpenTeamNews?: (teamUid: string, teamName: string) => void;
  /** Shown in place of the grid when no team matches, under the search and the pills so the viewer can step back. */
  emptyState: ReactNode;
  /**
   * The teams on screen are the Following list. Differs from the store's tab while the other tab's list loads: the
   * dimmed list keeps its own Add card (LAB-3653). Defaults to the store's tab.
   */
  isFollowingList?: boolean;
  /** The filters of the teams on screen, which `totalTeams` counts. Defaults to the store's. */
  shownSearchParams?: ITeamsSearchParams;
  /** The teams on screen are still the previous filters'. */
  isListStale?: boolean;
}

export function TeamList(props: TeamListProps) {
  const {
    teams: data,
    totalTeams,
    followingTotal,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    searchParams,
    userInfo,
    filterValues,
    isLoggedIn,
    onOpenTeamNews,
    emptyState,
    shownSearchParams = searchParams,
    isListStale = false,
  } = props;

  const analytics = useTeamAnalytics();
  const isFollowingOnly = searchParams.followingOnly === 'true';
  const isFollowingList = props.isFollowingList ?? isFollowingOnly;

  // Where the focus goes when the last filter chip leaves the page with it.
  const resultsRef = useRef<HTMLDivElement>(null);
  const focusResults = useCallback(() => resultsRef.current?.focus({ preventScroll: true }), []);

  const onTeamClickHandler = (e: React.MouseEvent, team: ITeam) => {
    if (!e.ctrlKey) {
      triggerLoader(true);
    }
    analytics.onTeamCardClicked(getAnalyticsTeamInfo(team), getAnalyticsUserInfo(userInfo));
  };

  return (
    <div className={s.root}>
      <div className={s.titleSec}>
        {/* Not a heading: the toolbar's "Teams" is the page's one h1 at every width (LAB-3089). */}
        <p className={s.title} aria-hidden="true">
          Teams
        </p>
        <div className={s.count}>({totalTeams})</div>
        {isLoggedIn && (
          <div className={s.scopeTabs}>
            <TeamsScopeTabs searchParams={searchParams} followingTotal={followingTotal} />
          </div>
        )}
      </div>
      <TeamsSearch className={s.mobileSearch} />
      <TeamsMobileFilters userInfo={userInfo} searchParams={searchParams} filterValues={filterValues} />
      {!isFollowingOnly && <TeamsQuickFilters totalTeams={totalTeams} userInfo={userInfo} />}
      <TeamsAppliedFilters
        totalTeams={totalTeams}
        shownSearchParams={shownSearchParams}
        isListStale={isListStale}
        onEmptied={focusResults}
        userInfo={userInfo}
      />
      {/* The cards and the empty state dim while a filter change loads, and a skeleton stands in when it is slow
          (LAB-3653); the search, the sheet and the pills above stay usable. The skeleton is the page's one (LAB-3658). */}
      <div ref={resultsRef} tabIndex={-1} role="group" aria-label="Teams list" className={s.results}>
        <FilterResults skeleton={<TeamsResultsSkeleton />}>
          {data.length === 0 && emptyState}
          {data.length > 0 && (
            <InfiniteScroll
              scrollableTarget="body"
              loader={null}
              hasMore={hasNextPage}
              dataLength={data.length}
              next={fetchNextPage}
              style={{ overflow: 'unset' }}
            >
              <div className={s.grid}>
                {!isFollowingList && userInfo && userInfo?.rbac?.status === 'APPROVED' && data?.length > 0 && (
                  <TeamAddCard userInfo={userInfo} viewType={VIEW_TYPE_OPTIONS.GRID} />
                )}
                {data.map((team: ITeam, index) => (
                  <div key={team.id} className={s.team} onClick={(e) => onTeamClickHandler(e, team)}>
                    <Link
                      prefetch={false}
                      href={`${PAGE_ROUTES.TEAMS}/${team?.id}`}
                      onClick={(e) => {
                        if (e.defaultPrevented) return;
                      }}
                    >
                      <TeamGridView
                        userInfo={userInfo}
                        team={team}
                        viewType={VIEW_TYPE_OPTIONS.GRID}
                        isLoggedIn={isLoggedIn}
                        searchParams={searchParams}
                        onOpenTeamNews={onOpenTeamNews}
                        isFirstScreen={isFirstScreenCard(index)}
                      />
                    </Link>
                  </div>
                ))}
                {isFetchingNextPage && <TeamTiles count={TEAMS_NEXT_PAGE_TILES} />}
              </div>
            </InfiniteScroll>
          )}
        </FilterResults>
      </div>
    </div>
  );
}
