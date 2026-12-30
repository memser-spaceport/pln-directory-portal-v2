'use client';

import { useSearchParams } from 'next/navigation';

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
  /** The URL params the list on screen was rendered for: the chosen pill's header follows them (LAB-3650). */
  listSearchParams: Record<string, string>;
}

/** The pill row under the toolbar and, with no filter or search applied, the collection cards. */
export function MembersQuickFilters(props: Props) {
  const { totalMembers, isListAtRest, listSearchParams } = props;

  // The store keeps the last visit's params until the URL is read into it. The server and the first render show the
  // URL's own pill and cards, so the list does not move down when the browser takes over.
  const isHydrated = useMembersFilterHydration((state) => state.isHydrated);
  const searchParams = useSearchParams();
  const urlParams = isHydrated ? undefined : searchParams;
  // The pills follow the store, so a press shows at once; the header follows the list.
  const { pills, collections, summary, choose } = useMembersQuickFilters(listSearchParams, urlParams);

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
