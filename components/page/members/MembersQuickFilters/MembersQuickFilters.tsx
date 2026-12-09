'use client';

import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';

import { useMembersQuickFilters } from './hooks/useMembersQuickFilters';
import { QuickFilterPills } from './components/QuickFilterPills';
import { AllMembersHeading } from './components/AllMembersHeading';
import { CollectionSummary } from './components/CollectionSummary';
import { MemberCollectionCard } from './components/MemberCollectionCard';

import s from './MembersQuickFilters.module.scss';

interface Props {
  /** The list's total for the "All members" heading; undefined while the list still shows a filtered total. */
  totalMembers: number | undefined;
}

/** The pill row under the toolbar and, with no filter or search applied, the collection cards. */
export function MembersQuickFilters(props: Props) {
  const { totalMembers } = props;

  const isHydrated = useMembersFilterHydration((state) => state.isHydrated);
  const { pills, collections, isAtRest, summary, choose } = useMembersQuickFilters();

  // The filter store keeps the last visit's params until the URL sync (in the later-streamed rail) reads this URL.
  if (!isHydrated) {
    return null;
  }

  return (
    <div className={s.root}>
      <QuickFilterPills pills={pills} onChoose={choose} />
      {summary && <CollectionSummary summary={summary} />}
      {isAtRest && (
        <>
          <div className={s.collections}>
            {collections.map((collection, index) => (
              <MemberCollectionCard
                key={collection.key}
                collection={collection}
                tone={index}
                onSeeAll={() => choose(collection.key)}
              />
            ))}
          </div>
          <AllMembersHeading total={totalMembers} />
        </>
      )}
    </div>
  );
}
