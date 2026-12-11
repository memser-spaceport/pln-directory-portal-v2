import { MouseEvent } from 'react';

import { ArrowRightIcon } from '@/components/icons';

import { DirectoryCollection } from '../../types';
import { AbstractArt } from './components/AbstractArt';
import { CollectionEntry } from './components/CollectionEntry';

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
    <section className={s.card} onClick={handleCardClick} aria-label={collection.title}>
      <div className={s.cover}>
        <AbstractArt seed={`${artSeed}-${collection.key}`} tone={tone} className={s.art} />
        <div className={s.coverHeader}>
          <div className={s.heading}>
            <h2 className={s.title}>
              {collection.title} {collection.total !== undefined && <span className={s.count}>{collection.total}</span>}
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
        {collection.entries.map((entry) => (
          <CollectionEntry key={entry.id} entry={entry} />
        ))}
      </div>
    </section>
  );
}
