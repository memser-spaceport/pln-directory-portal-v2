import { MouseEvent } from 'react';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

import { ArrowRightIcon } from '@/components/icons';

import { ENTRY_PLACEHOLDERS } from '../../constants';
import { DirectoryCollection } from '../../types';
import { AbstractArt } from './components/AbstractArt';
import { CollectionEntry, CollectionEntrySkeleton } from './components/CollectionEntry';

import s from './CollectionCard.module.scss';

interface Props {
  collection: DirectoryCollection;
  /** Seeds the cover with the collection key, so each directory's covers differ: "members", "teams". */
  artSeed: string;
  /** The card's place in the row: picks its cover's colours and lead shape. */
  tone: number;
  onSeeAll: () => void;
}

export function CollectionCard(props: Props) {
  const { collection, artSeed, tone, onSeeAll } = props;

  // A press anywhere on the card opens the collection; links and buttons inside keep their own press.
  // Keyboard users reach the same action through See all.
  const handleCardClick = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('a, button')) {
      return;
    }
    onSeeAll();
  };

  return (
    <section
      className={s.card}
      onClick={handleCardClick}
      aria-label={collection.title}
      aria-busy={collection.isLoading}
    >
      <div className={s.cover}>
        <AbstractArt seed={`${artSeed}-${collection.key}`} tone={tone} className={s.art} />
        <div className={s.coverHeader}>
          <div className={s.heading}>
            <h2 className={s.title}>
              {collection.title}{' '}
              {collection.isLoading ? (
                <span className={s.countSkeleton} aria-hidden="true">
                  <Skeleton
                    width={24}
                    height={14}
                    borderRadius={4}
                    baseColor="rgba(255, 255, 255, 0.35)"
                    highlightColor="rgba(255, 255, 255, 0.6)"
                  />
                </span>
              ) : (
                collection.total !== undefined && <span className={s.count}>{collection.total}</span>
              )}
            </h2>
            <p className={s.description}>{collection.description}</p>
          </div>
          <button type="button" className={s.seeAll} onClick={onSeeAll} aria-label={`See all ${collection.title}`}>
            See all
            <ArrowRightIcon />
          </button>
        </div>
      </div>
      <div className={s.people}>
        {collection.isLoading
          ? ENTRY_PLACEHOLDERS.map((index) => <CollectionEntrySkeleton key={index} isSquare={collection.isSquare} />)
          : collection.entries.map((entry) => <CollectionEntry key={entry.id} entry={entry} />)}
      </div>
    </section>
  );
}
