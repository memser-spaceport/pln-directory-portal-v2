'use client';

import clsx from 'clsx';
import { useCallback, useMemo, useRef, useState } from 'react';

import { useHomeAnalytics } from '@/analytics/home.analytics';
import type { IHomeEvents, IHomeRoles } from '@/types/home.types';
import type { ITeamNewsItem } from '@/types/team-news.types';
import type { PortfolioTile } from '@/components/page/explore-pl-network/data/portfolio';
import { useHomeFeed, type HomeFeedProps } from '@/components/page/home/TeamNews/hooks/useHomeFeed';
import { SHOW_POPULAR_THIS_WEEK } from '@/components/page/home/TeamNews/constants';
import { PopularThisWeekCard } from '@/components/page/home/TeamNews/components/NewsRail/components/PopularThisWeekCard';
import home from '@/app/page.module.css';

import { DealsSection } from './DealsSection';
import { FocusAreaCards } from './FocusAreaCards';
import type { FocusAreaLogoPiles } from './utils/focusAreaCards';
import { HomePostNews } from './HomePostNews';
import { HomeRail } from './HomeRail';
import { NetworkOverview } from './NetworkOverview';
import { NetworkUpdates } from './NetworkUpdates';
import { TeamsToFollowSection } from './TeamsToFollowSection';
import { useHomeDeals } from './useHomeDeals';
import s from './HomeV2.module.scss';

/**
 * The signed-in Home (LAB-3125), the prototype's member page (homepage-redesign-v0, `?state=signed-in`, agreed at
 * the 2026-11-02 design standup) on the production feed:
 *
 * 1. Network Updates: one stream of news and forum posts, beside one rail of open roles, upcoming events, Teams to
 *    follow, deals (with deals access only) and Popular this week. On phones the rail stacks after the stream.
 * 2. The focus areas, as on the signed-out page.
 *
 * No Quick Actions, no focus-area tabs and no Top stories band.
 */
export function SignedInHome({
  feed: feedProps,
  roles,
  events,
  portfolio,
  focusAreaLogoPiles,
  projectFocusAreaCounts = null,
  teamFocusAreaCounts = null,
}: {
  /** The production feed's data, as the previous Home's `TeamNews` takes it. */
  feed: HomeFeedProps;
  /** Null when the job board call failed: the section is left out. */
  roles: IHomeRoles | null;
  /** Null when the events call failed: the section is left out. */
  events: IHomeEvents | null;
  /** The merged portfolio as map tiles, for the network overview's map. */
  portfolio: PortfolioTile[];
  /** The focus-area cards' logo piles, built on the server from the merged portfolio. */
  focusAreaLogoPiles: FocusAreaLogoPiles;
  /** Projects per directory focus-area title; null when it failed, so every card keeps its Projects link. */
  projectFocusAreaCounts?: Record<string, number> | null;
  /** Teams per directory focus-area title (the Teams links' totals); null when it failed, so the cards show no count. */
  teamFocusAreaCounts?: Record<string, number> | null;
}) {
  const analytics = useHomeAnalytics();
  // Stories a lead posted from the header (LAB-3342): newest first, on top of the page's feed until the next load.
  const [posted, setPosted] = useState<ITeamNewsItem[]>([]);
  const handlePosted = useCallback((item: ITeamNewsItem) => setPosted((prev) => [item, ...prev]), []);
  const streamProps = useMemo<HomeFeedProps>(
    () =>
      posted.length === 0
        ? feedProps
        : { ...feedProps, allTabExtraItems: [...posted, ...(feedProps.allTabExtraItems ?? [])] },
    [feedProps, posted],
  );
  const feed = useHomeFeed(streamProps, {
    layout: 'stream',
    onTagScopeChange: (tags, action) => analytics.onFeedTagScopeChanged({ tags, action }),
  });
  const deals = useHomeDeals();
  // The rail beside the stream: the stream's cut lands where it ends.
  const railRef = useRef<HTMLElement | null>(null);
  const [railMounted, setRailMounted] = useState(false);
  const assignRail = useCallback((node: HTMLElement | null) => {
    railRef.current = node;
    setRailMounted(Boolean(node));
  }, []);
  // Deals and teams to follow arrive after the first paint. The cut measures again when they do.
  const fillKey = [
    railMounted ? 1 : 0,
    roles?.roles.length ?? 0,
    events?.events.length ?? 0,
    feed.suggestedTeams.length,
    deals?.deals.length ?? 0,
    feed.railPopularItems.length,
  ].join(':');

  return (
    <div className={home.home}>
      <div className={clsx(home.home__cn, s.memberPage)}>
        <div className={s.newsRow}>
          <NetworkUpdates
            feed={feed}
            fillTo={railRef}
            fillKey={fillKey}
            forYouTags={feedProps.forYouTags}
            headerAction={<HomePostNews existing={feed.allItems} onPosted={handlePosted} />}
          />

          {/* One full sidebar: every rail module is a section of a single card, divided by hairlines. */}
          <HomeRail railRef={assignRail} roles={roles} events={events} signedIn>
            <TeamsToFollowSection
              suggestions={feed.suggestedTeams}
              followedTeamUids={feed.followedTeamUids}
              onFollowToggle={feed.handleFollowToggle}
            />
            {/* Only with deals access; without it there is no locked teaser. */}
            {deals && <DealsSection deals={deals.deals} total={deals.total} />}
            {SHOW_POPULAR_THIS_WEEK && (
              <PopularThisWeekCard items={feed.railPopularItems} onPopularItemClick={feed.handlePopularItemClick} />
            )}
          </HomeRail>
        </div>

        {/* The focus areas, as signed out: they replace the previous Home's focus-area section. */}
        <section className={s.reposSection} aria-labelledby="home-focus-title">
          <h2 id="home-focus-title" className={s.rowTitle}>
            Browse by focus area
          </h2>
          <FocusAreaCards
            logoPiles={focusAreaLogoPiles}
            projectCounts={projectFocusAreaCounts}
            teamCounts={teamFocusAreaCounts}
          />
        </section>
      </div>

      {/* LAB-3174 item 6: the network overview under the focus areas, full width (outside the feed's column). */}
      <NetworkOverview portfolio={portfolio} />
    </div>
  );
}
