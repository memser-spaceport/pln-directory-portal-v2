'use client';

import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { DirectoryCollections } from '@/components/page/DirectoryCollections';

import { ALL_TITLE, ART_SEED } from './constants';
import { useMembersQuickFilters } from './hooks/useMembersQuickFilters';

interface Props {
  /** The list's total for the "All members" heading; undefined while the list still shows a filtered total. */
  totalMembers: number | undefined;
  /**
   * The list on screen was rendered with no filter or search (its URL params). The collection cards and the "All
   * members" heading follow the list, so they change when the new results arrive, not at the click (LAB-3650).
   */
  isListAtRest: boolean;
}

/** The pill row under the toolbar and, with no filter or search applied, the collection cards. */
export function MembersQuickFilters(props: Props) {
  const { totalMembers, isListAtRest } = props;

  const isHydrated = useMembersFilterHydration((state) => state.isHydrated);
  // The pills follow the store, so a press shows at once.
  const { pills, collections, summary, choose } = useMembersQuickFilters();

  // The filter store keeps the last visit's params until the URL sync (in the later-streamed rail) reads this URL.
  if (!isHydrated) {
    return null;
  }

  return (
    <DirectoryCollections
      pills={pills}
      onChoose={choose}
      summary={summary}
      isAtRest={isListAtRest}
      collections={collections}
      artSeed={ART_SEED}
      allTitle={ALL_TITLE}
      total={totalMembers}
    />
  );
}
