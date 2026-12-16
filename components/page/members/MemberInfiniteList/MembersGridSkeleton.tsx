import { clsx } from 'clsx';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

import { INITIAL_ITEMS_PER_PAGE } from '@/utils/constants';

import s from './MemberInfiniteList.module.scss';

const TILES = Array.from({ length: INITIAL_ITEMS_PER_PAGE });

interface Props {
  /** Signed-in cards have a location row from 1024px, so their tiles are taller there. */
  isUserLoggedIn?: boolean;
}

/**
 * The tiles that stand in for the member cards on a slow filter change (LAB-3650). Same grid as the cards (columns,
 * gaps, padding) and the height of a card, so the swap does not move the grid.
 */
export function MembersGridSkeleton({ isUserLoggedIn }: Props) {
  return (
    <div className={clsx(s.grid, isUserLoggedIn && s.skeletonGridSignedIn)}>
      {TILES.map((_, index) => (
        <Skeleton key={index} inline containerClassName={s.skeletonTile} />
      ))}
    </div>
  );
}
