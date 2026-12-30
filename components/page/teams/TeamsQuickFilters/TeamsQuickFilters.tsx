'use client';

import { useSearchParams } from 'next/navigation';

import { useTeamsFilterHydration } from '@/services/teams/useTeamsFilterHydration';
import type { IUserInfo } from '@/types/shared.types';
import { DirectoryCollections } from '@/components/page/DirectoryCollections';

import { ALL_TITLE, ART_SEED } from './constants';
import { useTeamsQuickFilters } from './hooks/useTeamsQuickFilters';

interface Props {
  totalTeams: number;
  userInfo?: IUserInfo;
}

/** The pill row under the toolbar and, with no filter or search applied, the collection cards. */
export function TeamsQuickFilters(props: Props) {
  const { totalTeams, userInfo } = props;

  // The store keeps the last visit's params until the URL is read into it. The server and the first render show the
  // URL's own pill and cards, so the list does not move down when the browser takes over.
  const isHydrated = useTeamsFilterHydration((state) => state.isHydrated);
  const searchParams = useSearchParams();
  const urlParams = isHydrated ? undefined : searchParams;
  const { pills, collections, isAtRest, summary, choose } = useTeamsQuickFilters(urlParams, userInfo);

  // The Following tab shows no pills. The page learns of the tab from the store, so before that the URL tells.
  if (urlParams?.get('followingOnly') === 'true') {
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
