import { clsx } from 'clsx';

import { CollectionSummaryData, DirectoryCollection, QuickFilterPill } from './types';
import { AllHeading } from './components/AllHeading';
import { CollectionCard } from './components/CollectionCard';
import { QuickFilterPills } from './components/QuickFilterPills';
import { CollectionSummary } from './components/CollectionSummary';

import s from './DirectoryCollections.module.scss';

interface Props<K extends string> {
  pills: QuickFilterPill<K>[];
  onChoose: (key: K) => void;
  summary: CollectionSummaryData | undefined;
  /** No filter or search applied: the cards and the "All …" heading show. */
  isAtRest: boolean;
  collections: DirectoryCollection<K>[];
  /** Seeds the card covers: "members", "teams". */
  artSeed: string;
  /** "All members", "All teams". */
  allTitle: string;
  /** The list's total for the "All …" heading; undefined while the list still shows a filtered total. */
  total: number | undefined;
}

/** The pill row under a directory's toolbar, a chosen pill's header and, at rest, the collection cards. */
export function DirectoryCollections<K extends string>(props: Props<K>) {
  const { pills, onChoose, summary, isAtRest, collections, artSeed, allTitle, total } = props;

  return (
    <div className={s.root}>
      <QuickFilterPills pills={pills} onChoose={onChoose} />
      {summary && <CollectionSummary summary={summary} />}
      {isAtRest && (
        <>
          <div className={clsx(s.collections, collections.length >= 4 && s.collectionsFour)}>
            {collections.map((collection, index) => (
              <CollectionCard
                key={collection.key}
                collection={collection}
                artSeed={artSeed}
                tone={index}
                onSeeAll={() => onChoose(collection.key)}
              />
            ))}
          </div>
          <AllHeading title={allTitle} total={total} />
        </>
      )}
    </div>
  );
}
