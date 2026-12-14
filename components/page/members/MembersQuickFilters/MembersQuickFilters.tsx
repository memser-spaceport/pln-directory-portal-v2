'use client';

import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { DirectoryCollections } from '@/components/page/DirectoryCollections';

import { ALL_TITLE, ART_SEED } from './constants';
import { useMembersQuickFilters } from './hooks/useMembersQuickFilters';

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
    <DirectoryCollections
      pills={pills}
      onChoose={choose}
      summary={summary}
      isAtRest={isAtRest}
      collections={collections}
      artSeed={ART_SEED}
      allTitle={ALL_TITLE}
      total={totalMembers}
    />
  );
}
