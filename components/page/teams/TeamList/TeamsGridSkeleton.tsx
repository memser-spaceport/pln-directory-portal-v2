import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

import { ITEMS_PER_PAGE } from '@/utils/constants';

import s from './TeamList.module.scss';

const TILES = Array.from({ length: ITEMS_PER_PAGE });

/**
 * The tiles that stand in for the team cards on a slow filter change (LAB-3653). Same grid as the cards (columns, gaps,
 * padding) and the height of a card, so the swap does not move the grid.
 */
export function TeamsGridSkeleton() {
  return (
    <div className={s.grid} data-testid="teams-grid-skeleton">
      {TILES.map((_, index) => (
        <Skeleton key={index} inline containerClassName={s.skeletonTile} />
      ))}
    </div>
  );
}
