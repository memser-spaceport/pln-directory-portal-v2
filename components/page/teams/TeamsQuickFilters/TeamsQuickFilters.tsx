'use client';

import { useTeamsFilterHydration } from '@/services/teams/useTeamsFilterHydration';
import { DirectoryCollections } from '@/components/page/DirectoryCollections';

import { ALL_TITLE, ART_SEED } from './constants';
import { useTeamsQuickFilters } from './hooks/useTeamsQuickFilters';

interface Props {
  totalTeams: number;
}

/** The pill row under the toolbar and, with no filter or search applied, the collection cards. */
export function TeamsQuickFilters(props: Props) {
  const { totalTeams } = props;

  const isHydrated = useTeamsFilterHydration((state) => state.isHydrated);
  const { pills, collections, isAtRest, summary, choose } = useTeamsQuickFilters();

  // The list renders the server's page 1 before the URL sync (in the later-streamed rail) reads this URL.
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
      total={totalTeams}
    />
  );
}
