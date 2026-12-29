'use client';

import { IUserInfo } from '@/types/shared.types';
import EmptyResult from '../../../../components/core/empty-result';
import Error from '../../../../components/core/error';
import { TeamsToolbar } from '../../../../components/page/teams/TeamsToolbar';
import { TeamList } from '@/components/page/teams/TeamList';
import styles from './page.module.css';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { triggerLoader } from '@/utils/common.utils';
import { useIsMobile } from '@/hooks/useIsMobile';
import { TeamNewsModal } from '@/components/page/team-details/TeamNews';
import { useTeamNewsCounts } from '@/services/team-news/hooks/useTeamNewsCounts';
import { SHOW_TEAM_NEWS_COUNT_CHIP } from '@/services/team-news/constants';
import { TeamsPageSkeleton } from '@/components/page/teams/TeamsSkeleton';
import { useTeamsFilters } from '../hooks/useGetTeamsFilterValues';
import { useGetTeamsFilterAsObjectFromStore } from '@/hooks/teams/useGetTeamsFilterAsObjectFromStore';
import { useActiveTeamFilters } from '@/components/page/teams/hooks/useActiveTeamFilters';
import { useInfiniteTeamsList } from '@/services/teams/hooks/useInfiniteTeamsList';
import type { ServerTeamsPage } from '@/services/teams/teamsListQuery';
import { useFollowingTeamsCount } from '@/services/follow/hooks/useFollowingTeamsCount';
import { FollowingEmptyState } from '@/components/page/teams/FollowingEmptyState';
import { FilterResultsLoadProvider } from '@/components/common/filters/FilterResultsLoader';

interface TeamsContentProps {
  userInfo: IUserInfo | undefined;
  isLoggedIn: boolean;
  /** Page 1 as the server fetched it, so the list is in the server HTML (LAB-2922). */
  serverPage?: ServerTeamsPage;
  /** The link to the A–Z index, under the list. Passed in because a sibling of this column lands beside it in `<main>`'s flex row (LAB-3184). */
  browseLink?: ReactNode;
}

export default function TeamsContent(props: TeamsContentProps) {
  const { userInfo, isLoggedIn, serverPage, browseLink } = props;

  const searchParams = useGetTeamsFilterAsObjectFromStore();
  const { clear: clearFilters } = useActiveTeamFilters();

  // Use the shared hook for filters
  const { filterValues, isError: isFiltersError } = useTeamsFilters(searchParams);

  // Single source of truth for the grid, the toolbar's total count, and pagination.
  const {
    data: teams,
    total: totalTeams,
    followingTotal,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: isLoadingTeams,
    isError: isTeamsError,
    isRefetching,
    isPreviousData,
    fetchStatus,
    shownSearchParams,
  } = useInfiniteTeamsList({ searchParams }, { serverPage });
  // Which list is on screen, All or Following: while the other tab's list loads, the dimmed one is still this one.
  const isFollowingList = shownSearchParams.followingOnly === 'true';

  /* A filter change keeps the previous filters' teams on screen, dimmed, while the new list loads (LAB-3653), as on
     Members: the toolbar, search, pills and the mobile filter sheet stay mounted. The list is fetched in the browser
     the moment the filters change, so the skeleton wait starts with that fetch. A fetch paused for the network
     (offline) counts as in flight too, so the skeleton stands in rather than the old list dimmed until reconnect. */
  const isListStale = isPreviousData;
  const listRequestKey = isPreviousData && fetchStatus !== 'idle' ? JSON.stringify(searchParams) : null;

  // Lives in its own cache entry, decoupled from the active tab, so it stays accurate
  // whether the user is following/unfollowing from the All tab or the Following tab.
  // Withhold the sync while a background refetch is in flight (e.g. right after switching to a
  // tab whose cache was just invalidated) — otherwise the stale cached value gets briefly synced
  // in before the fresh one arrives, flashing the wrong count.
  const liveFollowingTotal = useFollowingTeamsCount(isRefetching ? undefined : followingTotal);

  // Counts behind the "N new posts" chips, requested once per batch of teams the
  // grid has rendered. `team.id` IS the backend teamUid here — getTeamList maps
  // `id: team.uid` and its projection carries no `uid` field at all.
  //
  // Declared above the early returns below, which is not optional: hooks can't
  // sit under a conditional return.
  const teamUids = useMemo(() => teams.map((team) => team.id).filter(Boolean), [teams]);
  useTeamNewsCounts({ uids: teamUids, enabled: SHOW_TEAM_NEWS_COUNT_CHIP });

  // Which team's news is open over the grid. Held here rather than in TeamList
  // so it survives the `teams.length > 0` swap to an empty state, and well above
  // the memoized cards.
  const [newsModal, setNewsModal] = useState<{ teamUid: string; teamName: string } | null>(null);
  // Stable identity: TeamGridView is memo()'d with a shallow compare, so an
  // inline arrow here would re-render every card on every parent render.
  const openTeamNews = useCallback((teamUid: string, teamName: string) => {
    setNewsModal({ teamUid, teamName });
  }, []);
  const closeTeamNews = useCallback(() => setNewsModal(null), []);
  const isMobile = useIsMobile();

  /* The list does not wait for the filter values (LAB-2922). They only label the mobile filter sheet, which tolerates
     their absence, and on the server they are never fetched: waiting for them kept the server-rendered page 1 behind
     the skeleton. */
  const isLoading = isLoadingTeams;
  const isError = isTeamsError || isFiltersError;

  // Manage loader visibility: the progress bar runs while a list loads, the first one or a filter change's.
  const isLoaderOn = isLoading || isListStale;
  useEffect(() => {
    if (isLoaderOn) {
      triggerLoader(true);
    } else {
      triggerLoader(false);
    }
  }, [isLoaderOn]);

  if (isError) {
    return <Error />;
  }

  // Only before any list has loaded: once one has, a filter change dims it instead (FilterResults in TeamList). The
  // page's one skeleton, as in loading.tsx (LAB-3658).
  if (isLoading) {
    return <TeamsPageSkeleton />;
  }

  return (
    <FilterResultsLoadProvider isStale={isListStale} requestKey={listRequestKey}>
      <div className={styles.team__right__content}>
        <div className={styles.team__right__toolbar}>
          <TeamsToolbar
            totalTeams={totalTeams}
            followingTotal={liveFollowingTotal}
            userInfo={userInfo}
            isLoggedIn={isLoggedIn}
          />
        </div>
        <div className={styles.team__right__teamslist}>
          <TeamList
            teams={teams}
            totalTeams={totalTeams}
            followingTotal={liveFollowingTotal}
            hasNextPage={hasNextPage}
            fetchNextPage={fetchNextPage}
            isFetchingNextPage={isFetchingNextPage}
            searchParams={searchParams}
            userInfo={userInfo}
            filterValues={filterValues}
            isLoggedIn={isLoggedIn}
            onOpenTeamNews={openTeamNews}
            isFollowingList={isFollowingList}
            shownSearchParams={shownSearchParams}
            isListStale={isListStale}
            emptyState={isFollowingList ? <FollowingEmptyState /> : <EmptyResult onClearAll={clearFilters} />}
          />
        </div>
        {browseLink}

        {/* The chip's answer: this team's news, over the grid rather than instead
          of it. `total` is deliberately omitted — the chip counted 7 days and
          this box lists the whole archive, so it latches its own figure. */}
        {newsModal && (
          <TeamNewsModal
            isOpen
            focusUid={null}
            onClose={closeTeamNews}
            teamUid={newsModal.teamUid}
            teamName={newsModal.teamName}
            fullscreen={isMobile}
            source="teams-listing-modal"
          />
        )}
      </div>
    </FilterResultsLoadProvider>
  );
}
