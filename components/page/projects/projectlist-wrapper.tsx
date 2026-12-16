'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

import { INITIAL_ITEMS_PER_PAGE, VIEW_TYPE_OPTIONS } from '@/utils/constants';
import ProjectGridView from './project-grid-view';
import ProjectListView from './project-list-view';
import Link from 'next/link';
import { useProjectAnalytics } from '@/analytics/project.analytics';
import { getAnalyticsUserInfo, triggerLoader } from '@/utils/common.utils';
import ProjectAddCard from './project-add-card';
import { CardsLoader } from '@/components/core/loaders/CardsLoader';
import { ListLoader } from '@/components/core/loaders/ListLoader';
import InfiniteScroll from 'react-infinite-scroll-component';
import { useInfiniteProjectsList } from '@/services/projects/hooks/useInfiniteProjectsList';
import { useCurrentUserStore } from '@/services/auth/store';
import { FilterResults, FilterResultsLoadProvider } from '@/components/common/filters/FilterResultsLoader';

import { useProjectsListLoad, useProjectsViewType } from './useProjectsListLoad';

const SKELETON_TILES = Array.from({ length: INITIAL_ITEMS_PER_PAGE });

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

const ProjectlistWrapper = (props: any) => {
  const searchParams = props?.searchParams;
  // The view just picked shows at once, before the server's render for its URL (LAB-3653).
  const viewType = useProjectsViewType(searchParams);
  const { isStale, requestKey } = useProjectsListLoad(searchParams);
  /** Shown under the list when no project matches; it dims with the list while a filter change loads. */
  const emptyState: ReactNode = props?.emptyState;
  const projects = props?.projects ?? [];
  const userInfo = props?.userInfo;
  const totalProjects = props?.totalProjects;
  const isLoggedIn = props?.isLoggedIn;
  const { currentUser } = useCurrentUserStore();

  const analytics = useProjectAnalytics();

  const onNavigateToProject = (e: any, project: any) => {
    if (!e.ctrlKey) {
      triggerLoader(true);
    }
    analytics.onProjectClicked(getAnalyticsUserInfo(userInfo), {
      projectUid: project.id,
      projectName: project.name,
      from: 'project-list',
    });
  };

  const { data, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteProjectsList(
    {
      searchParams,
    },
    {
      initialData: { items: projects, total: totalProjects },
    },
  );

  const Loader = VIEW_TYPE_OPTIONS.GRID === viewType ? CardsLoader : ListLoader;

  // Grid ⇄ List cross-fades (LAB-3653): the old layout stays on top of the new one, on the page background, and fades
  // out over 150 ms. Reduced motion: it cuts.
  const [shownView, setShownView] = useState(viewType);
  const [leavingView, setLeavingView] = useState<string | null>(null);
  if (shownView !== viewType) {
    setShownView(viewType);
    setLeavingView(prefersReducedMotion() ? null : shownView);
  }
  const leavingRef = useRef<HTMLDivElement>(null);
  // The fade ends, or is cancelled (reduced motion turned on mid-fade): either way the old layout goes. Not the
  // cards' own animations, whose events bubble.
  const onLeavingDone = (event: Pick<Event, 'target' | 'currentTarget'>) => {
    if (event.target === event.currentTarget) setLeavingView(null);
  };
  useEffect(() => {
    const layer = leavingRef.current;
    if (!layer) return;
    layer.addEventListener('animationcancel', onLeavingDone);
    return () => layer.removeEventListener('animationcancel', onLeavingDone);
  });

  return (
    <FilterResultsLoadProvider isStale={isStale} requestKey={requestKey}>
      <div className="project-list">
        <div className="project-list__titlesec">
          {/* The mobile copy of the toolbar's h1, shown only below 1024px: a heading by role, so the page has one
              h1 element (LAB-3089). */}
          <p className="project-list__titlesec__title" role="heading" aria-level={1}>
            Projects
          </p>{' '}
          <div className="project-list__title__count">({totalProjects})</div>
        </div>
        {/* The cards and the empty result dim while a filter change loads, and a skeleton stands in when it is slow
            (LAB-3653); the toolbar and the filters stay usable. */}
        {/* styled-jsx scopes only the JSX written inside this tree, so the skeleton and both layouts are written here. */}
        <FilterResults
          skeleton={
            VIEW_TYPE_OPTIONS.GRID === viewType ? (
              <div className="project-list__grid" data-testid="projects-grid-skeleton">
                {SKELETON_TILES.map((_, index) => (
                  <div key={index} className="project-list__skeleton project-list__skeleton--grid">
                    <Skeleton borderRadius={12} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="project-list__list" data-testid="projects-list-skeleton">
                {SKELETON_TILES.map((_, index) => (
                  <div
                    key={index}
                    className="project-list__list__project project-list__skeleton project-list__skeleton--row"
                  >
                    <Skeleton borderRadius={12} />
                  </div>
                ))}
              </div>
            )
          }
        >
          <div className="project-list__views">
            {/* The layout on screen and, for 150 ms after Grid ⇄ List, the one being left, fading out on top of it. Keyed
                by view and in a fixed order, so the old layout's cards stay mounted while it fades (no second render). */}
            {[VIEW_TYPE_OPTIONS.GRID, VIEW_TYPE_OPTIONS.LIST].map((view) => {
              const isLeaving = view !== viewType && view === leavingView;
              if (view !== viewType && !isLeaving) return null;
              return (
                <div
                  key={view}
                  ref={isLeaving ? leavingRef : undefined}
                  className={isLeaving ? 'project-list__leaving' : 'project-list__layout'}
                  data-testid={isLeaving ? 'projects-leaving-view' : undefined}
                  aria-hidden={isLeaving || undefined}
                  inert={isLeaving || undefined}
                  onAnimationEnd={isLeaving ? onLeavingDone : undefined}
                >
                  <InfiniteScroll
                    scrollableTarget="body"
                    loader={null}
                    hasMore={!isLeaving && hasNextPage}
                    dataLength={data.length}
                    next={fetchNextPage}
                    style={{ overflow: 'unset' }}
                  >
                    <div className={`${VIEW_TYPE_OPTIONS.GRID === view ? 'project-list__grid' : 'project-list__list'}`}>
                      {isLoggedIn && currentUser?.rbac?.status === 'APPROVED' && totalProjects > 0 && (
                        <ProjectAddCard userInfo={userInfo} viewType={view} />
                      )}
                      {data?.map((project: any, index: number) => (
                        <Link
                          href={`/projects/${project.id}`}
                          key={`projectitem-${project.id}-${index}`}
                          prefetch={false}
                          className={`project-list__project ${VIEW_TYPE_OPTIONS.GRID === view ? 'project-list__grid__project' : 'project-list__list__project'}`}
                          onClick={(e) => onNavigateToProject(e, project)}
                        >
                          {VIEW_TYPE_OPTIONS.GRID === view && <ProjectGridView project={project} viewType={view} />}
                          {VIEW_TYPE_OPTIONS.LIST === view && <ProjectListView project={project} viewType={view} />}
                        </Link>
                      ))}
                      {!isLeaving && isFetchingNextPage && <Loader />}
                    </div>
                  </InfiniteScroll>
                </div>
              );
            })}
          </div>
          {emptyState}
        </FilterResults>
      </div>

      <style jsx>{`
        .project-list {
          width: 100%;
        }

        .project-list__titlesec {
          display: flex;
          gap: 4px;
          align-items: baseline;
          padding: 12px 16px;
          //position: sticky;
          //top: 150px;
          z-index: 3;
          background: #f1f5f9;
        }

        .project-list__titlesec__title {
          font-size: 24px;
          line-height: 40px;
          font-weight: 700;
          color: #0f172a;
        }

        .project-list__title__count {
          font-size: 14px;
          font-weight: 400;
          color: #64748b;
        }

        .project-list__project {
          cursor: pointer;
        }

        .project-list__views {
          position: relative;
        }

        /* The layout being left, on top of the new one, fading out (LAB-3653). */
        .project-list__leaving {
          position: absolute;
          inset: 0;
          overflow: hidden;
          background: #f1f5f9;
          pointer-events: none;
          animation: projectsViewFadeOut 150ms ease-out forwards;
        }

        @keyframes projectsViewFadeOut {
          to {
            opacity: 0;
          }
        }

        /* A loading tile: a grid card is 167.5 × 173px (289 × 285px from 1024px), a list row 158px (112px from 768px). */
        .project-list__skeleton :global(span) {
          display: block;
          height: 100%;
        }

        .project-list__skeleton--grid {
          height: 173px;
        }

        .project-list__skeleton--row {
          height: 158px;
        }

        @media (min-width: 768px) {
          .project-list__skeleton--row {
            height: 112px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .project-list__leaving {
            animation: none;
          }
        }

        .project-list__grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, 167.5px);
          justify-content: center;
          row-gap: 16px;
          column-gap: 16px;
          padding: 5px 8px;
        }

        .project-list__list {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin-bottom: 16px;
          padding: 5px 8px;
        }

        .project-list__list__project {
          width: 100%;
          padding: 0px 16px;
        }

        @media (min-width: 1024px) {
          .project-list__list__project {
            padding: 0px 0px;
          }

          .project-list__grid {
            grid-template-columns: repeat(auto-fit, 289px);
          }

          .project-list__skeleton--grid {
            height: 285px;
          }

          .project-list__titlesec {
            display: none;
          }

          .project-list__grid {
            padding: 8px 0;
          }

          .project-list__list {
            padding: unset;
          }
        }
      `}</style>
    </FilterResultsLoadProvider>
  );
};

export default ProjectlistWrapper;
