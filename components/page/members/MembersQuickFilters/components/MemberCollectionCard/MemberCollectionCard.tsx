import { MouseEvent } from 'react';

import { ArrowRightIcon } from '@/components/icons';

import { MemberCollection } from '../../types';
import { AbstractArt } from './components/AbstractArt';
import { CollectionMember } from './components/CollectionMember';

import s from './MemberCollectionCard.module.scss';

interface Props {
  collection: MemberCollection;
  /** The card's place in the row: picks its cover's colours and lead shape. */
  tone: number;
  onSeeAll: () => void;
}

export function MemberCollectionCard(props: Props) {
  const { collection, tone, onSeeAll } = props;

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
        <AbstractArt seed={`members-${collection.key}`} tone={tone} className={s.art} />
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
        {collection.members.map((member) => (
          <CollectionMember key={member.id} member={member} />
        ))}
      </div>
    </section>
  );
}
